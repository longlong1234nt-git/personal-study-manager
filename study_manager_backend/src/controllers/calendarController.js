// src/controllers/calendarController.js
const { Op, Sequelize } = require('sequelize');
// LẤY model từ index để chắc chắn có associations
const { Task, Exam, Subject, Tag, ItemTag } = require('../models');

// -------- Helpers --------
function parseDateISO(s) {
  if (!s) return null;
  const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? s : null;
}

function toISODateTime(dateStr, timeStr) {
  if (!dateStr) return null;
  if (!timeStr) return `${dateStr}T00:00:00`;
  return `${dateStr}T${timeStr.length === 5 ? timeStr + ':00' : timeStr}`;
}

// Local ISO (không có Z) để FE hiểu giờ local
function toLocalISOString(dateObj) {
  const pad = (n) => String(n).padStart(2, '0');
  const y = dateObj.getFullYear();
  const m = pad(dateObj.getMonth() + 1);
  const d = pad(dateObj.getDate());
  const hh = pad(dateObj.getHours());
  const mm = pad(dateObj.getMinutes());
  const ss = pad(dateObj.getSeconds());
  return `${y}-${m}-${d}T${hh}:${mm}:${ss}`;
}

// Cộng phút nhưng vẫn trả về local ISO (tránh UTC shift)
function addMinutes(dtIso, minutes) {
  if (!dtIso || !minutes) return null;
  const d = new Date(dtIso);
  if (Number.isNaN(d.getTime())) return null;
  d.setMinutes(d.getMinutes() + Number(minutes));
  return toLocalISOString(d);
}

// Gom tag theo item
async function fetchTagsForItems(user_id, itemType, ids = []) {
  if (!Array.isArray(ids) || ids.length === 0) return {};
  const links = await ItemTag.findAll({
    where: { item_type: itemType, item_id: { [Op.in]: ids } },
    attributes: ['item_id', 'tag_id'],
  });
  const tagIds = [...new Set(links.map(l => l.tag_id))];
  if (tagIds.length === 0) return {};

  const tags = await Tag.findAll({
    where: { user_id, tag_id: { [Op.in]: tagIds } },
    attributes: ['tag_id', 'tag_name', 'color_code'],
    order: [['tag_name', 'ASC']],
  });
  const tagMap = new Map(tags.map(t => [t.tag_id, t]));

  const result = {};
  for (const l of links) {
    const t = tagMap.get(l.tag_id);
    if (!t) continue;
    if (!result[l.item_id]) result[l.item_id] = [];
    result[l.item_id].push(t);
  }
  return result;
}

/**
 * GET /api/calendar?from=YYYY-MM-DD&to=YYYY-MM-DD
 * Trả về mảng events hợp nhất từ tasks + exams
 */
exports.listByRange = async (req, res) => {
  try {
    const user_id = req.userData.userId;

    // Khoảng ngày
    const fromQ = parseDateISO(req.query.from);
    const toQ   = parseDateISO(req.query.to);

    // Mặc định: tuần hiện tại (T2..CN)
    const today = new Date();
    let fromDefault, toDefault;
    {
      const d = new Date(today);
      const dow = d.getDay(); // 0..6
      const diffMon = (dow + 6) % 7;
      const start = new Date(d); start.setDate(d.getDate() - diffMon);
      const end   = new Date(start); end.setDate(start.getDate() + 6);
      fromDefault = start.toISOString().slice(0, 10);
      toDefault   = end.toISOString().slice(0, 10);
    }

    const fromDate = fromQ || fromDefault;
    const toDate   = toQ   || toDefault;

    // ---- TASKS: ép so sánh theo DATE(due_date) để tránh lệch TZ ----
    const tasks = await Task.findAll({
      where: {
        user_id,
        [Op.and]: [
          Sequelize.where(
            Sequelize.fn('date', Sequelize.col('due_date')),
            { [Op.between]: [fromDate, toDate] }
          )
        ]
      },
      attributes: ['task_id', 'task_title', 'due_date', 'is_completed'],
    });

    // ---- EXAMS (join Subject; KHÔNG chỉ định attributes cho Subject để tránh lỗi cột không tồn tại) ----
    const exams = await Exam.findAll({
      where: { user_id, exam_date: { [Op.between]: [fromDate, toDate] } },
      attributes: [
        'exam_id', 'exam_name', 'exam_date', 'start_time',
        'duration_minutes', 'room', 'subject_id',
      ],
      include: [
        {
          model: Subject,
          as: 'subject',
          required: false, // LEFT JOIN
          // Không set attributes -> Sequelize tự chọn cột có trong bảng
        },
      ],
    });

    // ---- Tags cho tasks & exams ----
    const taskIds = tasks.map(t => t.task_id);
    const examIds = exams.map(e => e.exam_id);
    const [taskTagMap, examTagMap] = await Promise.all([
      fetchTagsForItems(user_id, 'task', taskIds),
      fetchTagsForItems(user_id, 'exam', examIds),
    ]);

    // ---- Chuẩn hoá event ----
    const taskEvents = tasks.map(t => ({
      id: t.task_id,
      type: 'task',
      title: t.task_title,
      allDay: true,
      start: `${t.due_date}T00:00:00`,
      end: null,
      status: t.is_completed ? 'done' : 'todo',
      tags: taskTagMap[t.task_id] || [],
      raw: t,
    }));

    const examEvents = exams.map(e => {
      const startISO = toISODateTime(e.exam_date, e.start_time);
      const endISO   = addMinutes(startISO, e.duration_minutes || 0);

      // Fallback theo các tên cột có thể có trong bảng subjects
      const subj = e.subject || {};
      const subjName = subj.subject_name ?? subj.name ?? null;
      const subjCode = subj.subject_code ?? subj.code ?? null;

      return {
        id: e.exam_id,
        type: 'exam',
        title: e.exam_name || `Exam #${e.exam_id}`,
        allDay: false,
        start: startISO,
        end: endISO,
        room: e.room || null,
        subject: { name: subjName, code: subjCode },
        tags: examTagMap[e.exam_id] || [],
        raw: e,
      };
    });

    // Gộp & sắp xếp
    const events = [...taskEvents, ...examEvents].sort((a, b) =>
      String(a.start).localeCompare(String(b.start))
    );

    return res.json({ from: fromDate, to: toDate, events });
  } catch (err) {
    console.error('[calendar][listByRange] error:', err);
    return res.status(500).json({ message: 'Không tải được dữ liệu calendar.' });
  }
};

// GET /api/calendar/day/:date
exports.listByDay = async (req, res) => {
  const d = parseDateISO(req.params.date);
  if (!d) return res.status(400).json({ message: 'Định dạng ngày không hợp lệ (YYYY-MM-DD)' });
  req.query.from = d;
  req.query.to = d;
  return exports.listByRange(req, res);
};

// GET /api/calendar/week?date=YYYY-MM-DD
exports.listByWeek = async (req, res) => {
  const baseStr = parseDateISO(req.query.date);
  const base = baseStr ? new Date(baseStr) : new Date();
  const dow = base.getDay();
  const diffMon = (dow + 6) % 7;
  const start = new Date(base); start.setDate(base.getDate() - diffMon);
  const end   = new Date(start); end.setDate(start.getDate() + 6);
  req.query.from = start.toISOString().slice(0, 10);
  req.query.to   = end.toISOString().slice(0, 10);
  return exports.listByRange(req, res);
};
