// src/controllers/deckController.js
const { Op } = require('sequelize');
const Deck = require('../models/Deck');
const Card = require('../models/Card');

// helper lọc dữ liệu 
//Ví dụ: User gửi lên { deck_name: "ABC", role: "admin" }.
//  Nếu bạn ném cả cục này vào Database,
//  hacker có thể tự phong mình làm admin.
//  Hàm pick chỉ lấy đúng deck_name, vứt bỏ role.
function pick(obj, keys) {
  // Hàm này giống như cái rây lọc. Bạn đưa cho nó một cục dữ liệu to (obj) 
  // và danh sách những thứ cần lấy (keys). 
  // Nó sẽ lọc và trả về object mới chỉ chứa những thứ bạn cần.
  const out = {};
  for (const k of keys) if (Object.prototype.hasOwnProperty.call(obj, k)) out[k] = obj[k];
  return out;
}

exports.listDecks = async (req, res) => {
  try {
    const user_id = req.userData?.userId;// Lấy ID từ token (do middleware auth giải mã)
    if (!user_id) return res.status(401).json({ message: 'Unauthorized' });

//sequelize
    const rows = await Deck.findAll({
      where: { user_id },
      order: [['deck_id', 'ASC']]
    });

    // Luôn trả về mảng thuần
    const data = rows.map(r => r.get({ plain: true }));
    return res.json(data);
  } catch (e) {
    console.error('[decks][list] error:', e);
    return res.status(500).json({ message: 'Failed to list decks', detail: e.message });
  }
};

exports.getDeck = async (req, res) => {
  try {
    const user_id = req.userData?.userId;
    if (!user_id) return res.status(401).json({ message: 'Unauthorized' });

    const { deckId } = req.params;
    const row = await Deck.findOne({ where: { deck_id: deckId, user_id } });
    if (!row) return res.status(404).json({ message: 'Deck not found' });
    return res.json(row.get({ plain: true }));
  } catch (e) {
    console.error('[decks][get] error:', e);
    return res.status(500).json({ message: 'Failed to get deck', detail: e.message });
  }
};

exports.createDeck = async (req, res) => {
  try {
    const user_id = req.userData?.userId;
    if (!user_id) return res.status(401).json({ message: 'Unauthorized' });

    const { deck_name, description } = req.body || {};
    if (!deck_name || !deck_name.trim()) {
      return res.status(400).json({ message: 'deck_name is required' });
    }

    const row = await Deck.create({
      user_id,
      deck_name: deck_name.trim(),
      description: description || null,
    });

    // --- SOCKET EMIT ---
    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'DECK',
        action: 'CREATE',
        data: row
      });
    }
    // -------------------

    return res.status(201).json(row.get({ plain: true }));
  } catch (e) {
    console.error('[decks][create] error:', e);
    return res.status(500).json({ message: 'Failed to create deck', detail: e.message });
  }
};

exports.updateDeck = async (req, res) => {
  try {
    const user_id = req.userData?.userId;
    if (!user_id) return res.status(401).json({ message: 'Unauthorized' });

    const { deckId } = req.params;
    const payload = pick(req.body, ['deck_name', 'description']);

    const [n] = await Deck.update(payload, { where: { deck_id: deckId, user_id } });
    if (!n) return res.status(404).json({ message: 'Deck not found or not owned' });

    const row = await Deck.findOne({ where: { deck_id: deckId, user_id } });

    // --- SOCKET EMIT ---
    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'DECK',
        action: 'UPDATE',
        data: row
      });
    }
    // -------------------

    return res.json(row.get({ plain: true }));
  } catch (e) {
    console.error('[decks][update] error:', e);
    return res.status(500).json({ message: 'Failed to update deck', detail: e.message });
  }
};

exports.deleteDeck = async (req, res) => {
  try {
    const user_id = req.userData?.userId;
    if (!user_id) return res.status(401).json({ message: 'Unauthorized' });

    const { deckId } = req.params;
    const n = await Deck.destroy({ where: { deck_id: deckId, user_id } });
    if (!n) return res.status(404).json({ message: 'Deck not found or not owned' });

    // --- SOCKET EMIT ---
    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'DECK',
        action: 'DELETE',
        data: { deck_id: deckId }
      });
    }
    // -------------------

    return res.status(204).send();
  } catch (e) {
    console.error('[decks][delete] error:', e);
    return res.status(500).json({ message: 'Failed to delete deck', detail: e.message });
  }
};

/* ===== Cards =====
   Hỗ trợ ghi chú/từ vựng/công thức: front_text/back_text, latex_front/latex_back, tags, extra(JSONB)
*/
exports.listCardsInDeck = async (req, res) => {
  try {
    const user_id = req.userData?.userId;
    if (!user_id) return res.status(401).json({ message: 'Unauthorized' });

    const { deckId } = req.params;
    const rows = await Card.findAll({
      where: { user_id, deck_id: deckId },
      order: [['card_id', 'ASC']]
    });
    return res.json(rows.map(r => r.get({ plain: true })));
  } catch (e) {
    console.error('[cards][list] error:', e);
    return res.status(500).json({ message: 'Failed to list cards', detail: e.message });
  }
};

exports.createCard = async (req, res) => {
  try {
    const user_id = req.userData?.userId;
    if (!user_id) return res.status(401).json({ message: 'Unauthorized' });

    const { deckId } = req.params;
    const {
      front_text, back_text,
      latex_front, latex_back,
      tags, extra
    } = req.body || {};

    if (!front_text && !latex_front) {
      return res.status(400).json({ message: 'front_text or latex_front is required' });
    }

    const row = await Card.create({
      user_id,
      deck_id: Number(deckId),
      front_text: front_text || null,
      back_text:  back_text  || null,
      latex_front: latex_front || null,
      latex_back:  latex_back  || null,
      tags: Array.isArray(tags) ? tags : null,
      extra: extra || null
    });

    // --- SOCKET EMIT ---
    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'CARD',
        action: 'CREATE',
        data: row,
        deckId // Gửi kèm deckId để client biết card thuộc deck nào
      });
    }
    // -------------------

    return res.status(201).json(row.get({ plain: true }));
  } catch (e) {
    console.error('[cards][create] error:', e);
    return res.status(500).json({ message: 'Failed to create card', detail: e.message });
  }
};

exports.updateCard = async (req, res) => {
  try {
    const user_id = req.userData?.userId;
    if (!user_id) return res.status(401).json({ message: 'Unauthorized' });

    const { deckId, cardId } = req.params;
    const payload = pick(req.body, [
      'front_text', 'back_text', 'latex_front', 'latex_back', 'tags', 'extra'
    ]);

    const [n] = await Card.update(payload, { where: { user_id, deck_id: deckId, card_id: cardId } });
    if (!n) return res.status(404).json({ message: 'Card not found or not owned' });

    const row = await Card.findOne({ where: { user_id, deck_id: deckId, card_id: cardId } });

    // --- SOCKET EMIT ---
    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'CARD',
        action: 'UPDATE',
        data: row,
        deckId
      });
    }
    // -------------------

    return res.json(row.get({ plain: true }));
  } catch (e) {
    console.error('[cards][update] error:', e);
    return res.status(500).json({ message: 'Failed to update card', detail: e.message });
  }
};

exports.deleteCard = async (req, res) => {
  try {
    const user_id = req.userData?.userId;
    if (!user_id) return res.status(401).json({ message: 'Unauthorized' });

    const { deckId, cardId } = req.params;
    const n = await Card.destroy({ where: { user_id, deck_id: deckId, card_id: cardId } });
    if (!n) return res.status(404).json({ message: 'Card not found or not owned' });

    // --- SOCKET EMIT ---
    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'CARD',
        action: 'DELETE',
        data: { card_id: cardId },
        deckId
      });
    }
    // -------------------

    return res.status(204).send();
  } catch (e) {
    console.error('[cards][delete] error:', e);
    return res.status(500).json({ message: 'Failed to delete card', detail: e.message });
  }
};