// src/controllers/tagController.js
const { Op } = require('sequelize');
const Tag = require('../models/Tag');
const ItemTag = require('../models/ItemTag');

const Task = require('../models/Task');
const Note = require('../models/Note');
const Flashcard = require('../models/Flashcard');
const Deck = require('../models/Deck');
const Exam = require('../models/Exam');

// ===== Helpers =====
const ALLOWED_TYPES = new Set(['task', 'note', 'flashcard', 'deck', 'exam']);

function cleanStr(s) { return typeof s === 'string' ? s.trim() : s; }

async function findOwnedItem(userId, itemType, itemId) {
  if (itemType === 'task') return Task.findOne({ where: { task_id: itemId, user_id: userId } });
  if (itemType === 'note') return Note.findOne({ where: { note_id: itemId, user_id: userId } });
  if (itemType === 'deck') return Deck.findOne({ where: { deck_id: itemId, user_id: userId } });
  if (itemType === 'exam') return Exam.findOne({ where: { exam_id: itemId, user_id: userId } });
  if (itemType === 'flashcard') {
    const fc = await Flashcard.findOne({
      where: { card_id: itemId },
      include: [{ model: Deck, attributes: ['user_id'] }]
    });
    return (fc && fc.Deck && fc.Deck.user_id === userId) ? fc : null;
  }
  return null;
}

// ===== Tạo một tag mới =====
exports.createTag = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const tag_name = cleanStr(req.body.tag_name);
    const color_code = cleanStr(req.body.color_code) || null;

    if (!tag_name) {
      return res.status(400).json({ message: 'tag_name là bắt buộc' });
    }

    const existed = await Tag.findOne({
      where: { user_id, tag_name: { [Op.iLike]: tag_name } }
    });
    if (existed) {
      return res.status(409).json({ message: 'Tag đã tồn tại' });
    }

    const newTag = await Tag.create({ tag_name, color_code, user_id });

    // --- SOCKET EMIT ---
    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'TAG',
        action: 'CREATE',
        data: newTag
      });
    }
    // -------------------

    return res.status(201).json(newTag);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

exports.deleteTag = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const { tagId } = req.params;

    // 1. Tìm và xóa Tag thuộc về user này
    // (Lưu ý: Các liên kết ItemTag sẽ tự động bị xóa nếu DB có cài CASCADE, 
    // hoặc bạn có thể xóa thủ công ItemTag trước nếu cần chặt chẽ)
    const deleted = await Tag.destroy({ 
      where: { tag_id: tagId, user_id } 
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Tag không tồn tại hoặc không thuộc quyền sở hữu.' });
    }

    // --- SOCKET EMIT (Báo cho các máy khác biết) ---
    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'TAG',
        action: 'DELETE',
        data: { tag_id: Number(tagId) }
      });
    }
    // -----------------------------------------------

    return res.status(204).send();
  } catch (error) {
    console.error('[tags][delete] error:', error);
    return res.status(500).json({ error: error.message });
  }
};
// ===== Lấy tất cả tag của người dùng =====
exports.getTags = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const tags = await Tag.findAll({
      where: { user_id },
      order: [['tag_name', 'ASC']]
    });
    return res.status(200).json(tags);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ===== Gắn 1 tag vào item =====
exports.attachTag = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const { itemType, itemId } = req.params;
    const { tag_id } = req.body;

    if (!ALLOWED_TYPES.has(itemType)) {
      return res.status(400).json({ message: 'itemType không hợp lệ' });
    }
    if (!tag_id) {
      return res.status(400).json({ message: 'tag_id là bắt buộc' });
    }

    const tag = await Tag.findOne({ where: { tag_id, user_id } });
    if (!tag) return res.status(404).json({ message: 'Tag không tồn tại hoặc không thuộc bạn' });

    const item = await findOwnedItem(user_id, itemType, itemId);
    if (!item) return res.status(404).json({ message: 'Item không tồn tại hoặc không thuộc bạn' });

    const [row, created] = await ItemTag.findOrCreate({
      where: { item_type: itemType, item_id: itemId, tag_id }
    });

    // --- SOCKET EMIT ---
    if (req.io && created) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'TAG',
        action: 'ATTACH',
        data: { itemType, itemId, tagId: tag_id }
      });
    }
    // -------------------

    return res.status(created ? 201 : 200).json({
      attached: true,
      created: !!created
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ===== Tháo 1 tag khỏi item =====
exports.detachTag = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const { itemType, itemId, tagId } = req.params;

    if (!ALLOWED_TYPES.has(itemType)) {
      return res.status(400).json({ message: 'itemType không hợp lệ' });
    }

    const tag = await Tag.findOne({ where: { tag_id: tagId, user_id } });
    if (!tag) return res.status(404).json({ message: 'Tag không tồn tại hoặc không thuộc bạn' });

    const item = await findOwnedItem(user_id, itemType, itemId);
    if (!item) return res.status(404).json({ message: 'Item không tồn tại hoặc không thuộc bạn' });

    const n = await ItemTag.destroy({
      where: { item_type: itemType, item_id: itemId, tag_id: tagId }
    });

    // --- SOCKET EMIT ---
    if (req.io && n > 0) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'TAG',
        action: 'DETACH',
        data: { itemType, itemId, tagId }
      });
    }
    // -------------------

    return res.json({ detached: n > 0 });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ... (Các hàm getTagsForItem và bulkGetTags giữ nguyên vì chỉ là READ)
exports.getTagsForItem = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const { itemType, itemId } = req.params;

    if (!ALLOWED_TYPES.has(itemType)) {
      return res.status(400).json({ message: 'itemType không hợp lệ' });
    }
    const item = await findOwnedItem(user_id, itemType, itemId);
    if (!item) return res.status(404).json({ message: 'Item không tồn tại' });

    const links = await ItemTag.findAll({
      where: { item_type: itemType, item_id: itemId }
    });
    const tagIds = links.map(l => l.tag_id);
    if (!tagIds.length) return res.json([]);

    const tags = await Tag.findAll({
      where: { user_id, tag_id: tagIds },
      order: [['tag_name', 'ASC']]
    });
    return res.json(tags);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

exports.bulkGetTags = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const itemType = cleanStr(req.query.itemType);
    const ids = String(req.query.ids || '')
      .split(',').map(s => s.trim()).filter(Boolean).map(Number);

    if (!ALLOWED_TYPES.has(itemType)) {
      return res.status(400).json({ message: 'itemType không hợp lệ' });
    }
    if (!ids.length) return res.json({});

    const links = await ItemTag.findAll({ where: { item_type: itemType, item_id: ids } });
    if (!links.length) return res.json({});

    const tagIds = [...new Set(links.map(l => l.tag_id))];
    const tags = await Tag.findAll({ where: { user_id, tag_id: tagIds } });

    const tagMap = new Map(tags.map(t => [t.tag_id, t]));
    const out = {};
    for (const id of ids) out[id] = [];
    for (const l of links) {
      const t = tagMap.get(l.tag_id);
      if (t) out[l.item_id].push(t);
    }
    return res.json(out);
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
};