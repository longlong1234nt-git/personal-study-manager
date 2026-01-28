// src/controllers/notificationController.js
const { Op } = require('sequelize');
const { Task, Exam, Subject } = require('../models');

// Helpers
function parseIntOr(v, d) {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : d;
}
function ymd(d = new Date()) {
  return new Date(d).toISOString().slice(0, 10); // YYYY-MM-DD (UTC-cut, đủ cho so sánh DATE)
}
function addDaysStr(dateStr, n) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + n);
  return ymd(d);
}
function toISODateTime(dateStr, timeStr) {
  if (!dateStr) return null;
  if (!timeStr) return `${dateStr}T00:00:00`;
  return `${dateStr}T${timeStr.length === 5 ? timeStr + ':00' : timeStr}`;
}

exports.list = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    // windowDays: khoảng “sắp tới” (mặc định 7 ngày)
    const windowDays = parseIntOr(req.query.windowDays, 7);
    const today = ymd(new Date());
    const toDate = addDaysStr(today, windowDays);

    // 1) Tasks: due_date trong khoảng [today .. today+windowDays]
    const tasks = await Task.findAll({
      where: {
        user_id,
        is_completed: false,
        due_date: { [Op.between]: [today, toDate] },
      },
      attributes: ['task_id', 'task_title', 'due_date', 'is_completed'],
      order: [['due_date', 'ASC']],
    });

    // 2) Exams: exam_date trong khoảng
    const exams = await Exam.findAll({
      where: {
        user_id,
        exam_date: { [Op.between]: [today, toDate] },
      },
      attributes: ['exam_id', 'exam_name', 'exam_date', 'start_time', 'duration_minutes', 'room', 'subject_id'],
      include: [
        { model: Subject, as: 'subject', required: false } // lấy tên/mã nếu có
      ],
      order: [['exam_date', 'ASC'], ['start_time', 'ASC']],
    });

    const nowMs = Date.now();
    function daysLeft(ts) {
      const diff = new Date(ts).getTime() - nowMs;
      return Math.ceil(diff / (24 * 3600 * 1000));
    }

    const items = [];

    // Push task items
    for (const t of tasks) {
//      const at = `${t.due_date}T23:59:59`; // coi hạn cuối ngày
      const at = `${ymd(t.due_date)}T23:59:59`;
      const dleft = daysLeft(at);
      items.push({
        key: `task:${t.task_id}`,
        item_type: 'task',
        item_id: t.task_id,
        title: t.task_title,
        at, // ISO
        when_label: dleft <= 0 ? 'Hôm nay' : (dleft === 1 ? 'Ngày mai' : `Còn ${dleft} ngày`),
        priority: dleft <= 0 ? 'urgent' : (dleft <= 3 ? 'soon' : 'normal'),
        href: `/tasks/${t.task_id}`,
      });
    }

    // Push exam items
    for (const e of exams) {
      const at = toISODateTime(e.exam_date, e.start_time);
      const dleft = daysLeft(at);
      const subj = e.subject || {};
      const sName = subj.subject_name ?? subj.name ?? '';
      const sCode = subj.subject_code ?? subj.code ?? '';
      items.push({
        key: `exam:${e.exam_id}`,
        item_type: 'exam',
        item_id: e.exam_id,
        title: e.exam_name || `Kỳ thi ${sCode || sName || `#${e.exam_id}`}`,
        subtitle: [sCode, sName].filter(Boolean).join(' • ') || undefined,
        room: e.room || undefined,
        at,
        when_label: dleft <= 0 ? 'Hôm nay' : (dleft === 1 ? 'Ngày mai' : `Còn ${dleft} ngày`),
        priority: dleft <= 0 ? 'urgent' : (dleft <= 3 ? 'soon' : 'normal'),
        href: `/exams/${e.exam_id}/edit`,
      });
    }

    // Sắp xếp theo thời điểm tới hạn
    items.sort((a, b) => String(a.at).localeCompare(String(b.at)));

    res.json({
      now: new Date().toISOString(),
      windowDays,
      items,
    });
  } catch (err) {
    console.error('[notifications][list] error:', err);
    res.status(500).json({ message: 'Không tải được thông báo.' });
  }
};
