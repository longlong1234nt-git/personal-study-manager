// src/controllers/subjectController.js
const asyncHandler = require('express-async-handler');
const Subject = require('../models/Subject');

// Chuẩn hoá mã màu, fallback khi sai định dạng
function normalizeColor(c) {
  if (!c) return '#FFFFFF';
  const s = String(c).trim();
  return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(s) ? s.toUpperCase() : '#FFFFFF';
}

/** GET /api/subjects */
// Lấy tất cả môn học của người dùng
exports.getSubjects = async (req, res) => {
  try {
    const user_id = req.userData?.userId;
    if (!user_id) return res.status(401).json({ message: 'Unauthorized' });

    const rows = await Subject.findAll({
      where: { user_id },
      order: [['subject_name', 'ASC'], ['subject_id', 'ASC']]
    });

    // ⬇️ NGĂN CACHE TRÌNH DUYỆT/PROXY
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');

    console.log('[subjects][list] user:', user_id, 'count:', rows.length);
    return res.json(rows);
  } catch (e) {
    console.error('[subjects][list] error:', e);
    return res.status(500).json({ message: 'Failed to fetch subjects', detail: e.message });
  }
};

/** POST /api/subjects  body: { subject_name, color_code? } */
exports.createSubject = asyncHandler(async (req, res) => {
  const user_id = req.userData?.userId;
  if (!user_id) return res.status(401).json({ message: 'Unauthorized' });

  const { subject_name, color_code } = req.body || {};
  if (!subject_name || !subject_name.trim()) {
    return res.status(400).json({ message: 'subject_name is required' });
  }

  const row = await Subject.create({
    user_id,
    subject_name: subject_name.trim(),
    color_code: normalizeColor(color_code)
  });

  console.log('[subjects][create] user:', user_id, 'id:', row.subject_id);

  // --- SOCKET EMIT ---
  if (req.io) {
    req.io.to(`user_${user_id}`).emit('data_updated', {
      type: 'SUBJECT',
      action: 'CREATE',
      data: row
    });
  }
  // -------------------

  return res.status(201).json(row);
});

/** PUT /api/subjects/:id  body: { subject_name?, color_code? } */
exports.updateSubject = asyncHandler(async (req, res) => {
  const user_id = req.userData?.userId;
  if (!user_id) return res.status(401).json({ message: 'Unauthorized' });

  const { id } = req.params;
  const payload = {};
  if (typeof req.body?.subject_name === 'string') {
    if (!req.body.subject_name.trim()) {
      return res.status(400).json({ message: 'subject_name cannot be empty' });
    }
    payload.subject_name = req.body.subject_name.trim();
  }
  if (typeof req.body?.color_code === 'string') {
    payload.color_code = normalizeColor(req.body.color_code);
  }

  const [count] = await Subject.update(payload, { where: { subject_id: id, user_id } });
  if (!count) return res.status(404).json({ message: 'Subject not found' });

  const row = await Subject.findOne({ where: { subject_id: id, user_id } });
  console.log('[subjects][update] user:', user_id, 'id:', id);

  // --- SOCKET EMIT ---
  if (req.io) {
    req.io.to(`user_${user_id}`).emit('data_updated', {
      type: 'SUBJECT',
      action: 'UPDATE',
      data: row
    });
  }
  // -------------------

  return res.json(row);
});

/** DELETE /api/subjects/:id */
exports.deleteSubject = asyncHandler(async (req, res) => {
  const user_id = req.userData?.userId;
  if (!user_id) return res.status(401).json({ message: 'Unauthorized' });

  const { id } = req.params;
  const deleted = await Subject.destroy({ where: { subject_id: id, user_id } });
  if (!deleted) return res.status(404).json({ message: 'Subject not found' });

  console.log('[subjects][delete] user:', user_id, 'id:', id);

  // --- SOCKET EMIT ---
  if (req.io) {
    req.io.to(`user_${user_id}`).emit('data_updated', {
      type: 'SUBJECT',
      action: 'DELETE',
      data: { subject_id: id }
    });
  }
  // -------------------

  return res.status(204).send();
});