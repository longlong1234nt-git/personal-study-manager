// src/controllers/examController.js
const { Op } = require('sequelize');
const Exam = require('../models/Exam');

function isValidDateISO(d) { return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d); }
function isValidTime(t)    { return typeof t === 'string' && /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.test(t); }
function pick(obj, keys) { const out = {}; for (const k of keys) if (k in obj) out[k] = obj[k]; return out; }

// CREATE
exports.createExam = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const { subject_id, exam_name, exam_date, start_time, room, note, duration_minutes } = req.body;

    // if (!subject_id) return res.status(400).json({ message: 'subject_id is required' });
    if (!exam_name || typeof exam_name !== 'string') return res.status(400).json({ message: 'exam_name is required' });
    if (!isValidDateISO(exam_date)) return res.status(400).json({ message: 'exam_date must be YYYY-MM-DD' });
    if (start_time && !isValidTime(start_time)) return res.status(400).json({ message: 'start_time must be HH:MM or HH:MM:SS' });

    const newExam = await Exam.create({
      subject_id,
      exam_name: exam_name.trim(),
      exam_date,
      start_time: start_time || null,
      duration_minutes: (duration_minutes ?? null),
      room: room || null,
      note: note || null,
      user_id
    });

    // --- SOCKET EMIT ---
    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'EXAM',
        action: 'CREATE',
        data: newExam
      });
    }
    // -------------------

    return res.status(201).json(newExam);
  } catch (error) {
    console.error('[exams][create] error:', error);
    return res.status(500).json({ error: error.message });
  }
};

// LIST
exports.getExams = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const { from, to, subject_id, q } = req.query;
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '50', 10)));
    const offset = (page - 1) * limit;

    const where = { user_id };

    if (from || to) {
      const range = {};
      if (from) {
        if (!isValidDateISO(from)) return res.status(400).json({ message: 'from must be YYYY-MM-DD' });
        range[Op.gte] = from;
      }
      if (to) {
        if (!isValidDateISO(to)) return res.status(400).json({ message: 'to must be YYYY-MM-DD' });
        range[Op.lte] = to;
      }
      where.exam_date = range;
    }

    if (subject_id) where.subject_id = subject_id;
    if (q && typeof q === 'string') where.exam_name = { [Op.iLike]: `%${q.trim()}%` };

    const result = await Exam.findAndCountAll({
      where,
      // 🔧 Tránh lỗi 500 do cột không tồn tại: chỉ sort theo cột chắc chắn
      order: [['exam_date', 'ASC'], ['exam_id', 'ASC']],
      limit,
      offset
    });

    return res.json({ data: result.rows, pagination: { page, limit, total: result.count } });
  } catch (error) {
    console.error('[exams][list] error:', error);
    return res.status(500).json({ error: error.message });
  }
};

// READ ONE
exports.getExam = async (req, res) => {
  try {
    const { examId } = req.params;
    const user_id = req.userData.userId;
    const row = await Exam.findOne({ where: { exam_id: examId, user_id } });
    if (!row) return res.status(404).json({ message: 'Exam not found' });
    return res.json(row);
  } catch (error) {
    console.error('[exams][getOne] error:', error);
    return res.status(500).json({ error: error.message });
  }
};

// UPDATE
exports.updateExam = async (req, res) => {
  try {
    const { examId } = req.params;
    const user_id = req.userData.userId;
    const payload = pick(req.body, [
      'subject_id', 'exam_name', 'exam_date', 'start_time', 'duration_minutes', 'room', 'note'
    ]);

    if (payload.exam_date && !isValidDateISO(payload.exam_date))
      return res.status(400).json({ message: 'exam_date must be YYYY-MM-DD' });
    if (payload.start_time && !isValidTime(payload.start_time))
      return res.status(400).json({ message: 'start_time must be HH:MM or HH:MM:SS' });

    const [updated] = await Exam.update(payload, { where: { exam_id: examId, user_id } });
    if (!updated) return res.status(404).json({ message: 'Exam not found or user not authorized' });

    const updatedExam = await Exam.findOne({ where: { exam_id: examId, user_id } });

    // --- SOCKET EMIT ---
    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'EXAM',
        action: 'UPDATE',
        data: updatedExam
      });
    }
    // -------------------

    return res.status(200).json(updatedExam);
  } catch (error) {
    console.error('[exams][update] error:', error);
    return res.status(500).json({ error: error.message });
  }
};

// DELETE
exports.deleteExam = async (req, res) => {
  try {
    const { examId } = req.params;
    const user_id = req.userData.userId;
    const deleted = await Exam.destroy({ where: { exam_id: examId, user_id } });
    if (!deleted) return res.status(404).json({ message: 'Exam not found or user not authorized' });

    // --- SOCKET EMIT ---
    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'EXAM',
        action: 'DELETE',
        data: { exam_id: examId }
      });
    }
    // -------------------

    return res.status(204).send();
  } catch (error) {
    console.error('[exams][delete] error:', error);
    return res.status(500).json({ error: error.message });
  }
};