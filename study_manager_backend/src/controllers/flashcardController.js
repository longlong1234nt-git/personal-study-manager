// src/controllers/flashcardController.js
const { Deck, Flashcard } = require('../models');

// ===== Helpers =====
async function assertDeckOwned(deckId, userId) {
  return Deck.findOne({ where: { deck_id: deckId, user_id: userId } });
}

async function findCardOwned(cardId, userId) {
  // cần associations: Flashcard.belongsTo(Deck, { foreignKey: 'deck_id' })
  const card = await Flashcard.findOne({
    where: { card_id: cardId },
    include: [{ model: Deck, attributes: ['deck_id', 'user_id'] }],
  });
  if (!card || !card.Deck || card.Deck.user_id !== userId) return null;
  return card;
}

function pick(obj, keys) {
  const out = {};
  for (const k of keys) if (Object.prototype.hasOwnProperty.call(obj, k)) out[k] = obj[k];
  return out;
}

// ===== Lấy tất cả thẻ của 1 deck =====
// GET /api/decks/:deckId/cards
exports.listInDeck = async (req, res) => {
  try {
    const { deckId } = req.params;
    const user_id = req.userData.userId;

    const deck = await assertDeckOwned(deckId, user_id);
    if (!deck) return res.status(404).json({ message: 'Deck không tồn tại hoặc không thuộc bạn.' });

    const rows = await Flashcard.findAll({
      where: { deck_id: deckId },
      attributes: ['card_id', 'deck_id', 'front_text', 'back_text'], // <— bỏ note để khỏi lỗi
      order: [['card_id', 'ASC']],
    });

    return res.json(rows);
  } catch (error) {
    console.error('[cards][listInDeck] error:', error);
    return res.status(500).json({ message: 'Không tải được danh sách thẻ.' });
  }
};

// ===== Tạo 1 thẻ mới trong deck =====
// POST /api/decks/:deckId/cards
exports.createInDeck = async (req, res) => {
  try {
    const { deckId } = req.params;
    const user_id = req.userData.userId;

    const deck = await assertDeckOwned(deckId, user_id);
    if (!deck) return res.status(404).json({ message: 'Deck không tồn tại hoặc không thuộc bạn.' });

    const { front_text, back_text /*, note*/ } = pick(req.body, ['front_text', 'back_text', 'note']);
    if (!front_text || typeof front_text !== 'string') {
      return res.status(400).json({ message: 'front_text là bắt buộc' });
    }

    const row = await Flashcard.create({
      deck_id: deckId,
      front_text: front_text.trim(),
      back_text: back_text ? String(back_text) : null,
      // note: note ? String(note) : null, // <-- TẠM THỜI bỏ để tránh lỗi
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

    return res.status(201).json(row);
  } catch (error) {
    console.error('[cards][createInDeck] error:', error);
    return res.status(500).json({ message: 'Tạo thẻ thất bại.' });
  }
};

// ===== Cập nhật 1 thẻ =====
// PUT /api/decks/:deckId/cards/:cardId
exports.updateFlashcard = async (req, res) => {
  try {
    const { deckId, cardId } = req.params;
    const user_id = req.userData.userId;

    const deck = await assertDeckOwned(deckId, user_id);
    if (!deck) return res.status(404).json({ message: 'Deck không tồn tại hoặc không thuộc bạn.' });

    const card = await Flashcard.findOne({ where: { card_id: cardId, deck_id: deckId } });
    if (!card) return res.status(404).json({ message: 'Flashcard không tồn tại trong deck.' });

    const payload = {};
    if (typeof req.body.front_text === 'string' || typeof req.body.front === 'string') {
      payload.front_text = (req.body.front_text ?? req.body.front).trim();
    }
    if (typeof req.body.back_text === 'string' || typeof req.body.back === 'string') {
      payload.back_text = (req.body.back_text ?? req.body.back);
    }
    if (typeof req.body.note === 'string') payload.note = req.body.note;

    if (!Object.keys(payload).length) {
      return res.status(400).json({ message: 'Không có trường hợp lệ để cập nhật.' });
    }

    await card.update(payload);

    // --- SOCKET EMIT ---
    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'CARD',
        action: 'UPDATE',
        data: card,
        deckId
      });
    }
    // -------------------

    return res.json(card);
  } catch (error) {
    console.error('[cards][update] error:', error);
    return res.status(500).json({ message: 'Cập nhật thẻ thất bại.' });
  }
};

// ===== Xoá 1 thẻ trong deck =====
// DELETE /api/decks/:deckId/cards/:cardId
exports.deleteInDeck = async (req, res) => {
  try {
    const { deckId, cardId } = req.params;
    const user_id = req.userData.userId;

    const deck = await assertDeckOwned(deckId, user_id);
    if (!deck) return res.status(404).json({ message: 'Deck không tồn tại hoặc không thuộc bạn.' });

    const deleted = await Flashcard.destroy({ where: { card_id: cardId, deck_id: deckId } });
    if (!deleted) return res.status(404).json({ message: 'Flashcard không tồn tại hoặc không thuộc bạn.' });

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
  } catch (error) {
    console.error('[cards][deleteInDeck] error:', error);
    return res.status(500).json({ message: 'Xoá thẻ thất bại.' });
  }
};

// ==== Alias cho code cũ (nếu FE gọi tên cũ) ====
exports.createFlashcardInDeck = exports.createInDeck;
exports.getFlashcardsInDeck   = exports.listInDeck;
exports.deleteFlashcard       = exports.deleteInDeck;

// ==== REVIEW: tạm thời trả [] để FE không lỗi ====
exports.listDueInDeck = async (req, res) => {
  try {
    const { deckId } = req.params;
    const user_id = req.userData.userId;
    const deck = await assertDeckOwned(deckId, user_id);
    if (!deck) return res.status(404).json({ message: 'Deck không tồn tại hoặc không thuộc bạn.' });
    return res.json([]); // Chưa bật SRS → trả rỗng
  } catch (e) {
    return res.json([]); // an toàn
  }
};

exports.reviewOne = (_req, res) => res.status(501).json({ message: 'SRS chưa bật.' });