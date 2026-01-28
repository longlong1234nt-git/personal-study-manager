// src/controllers/focusController.js
const { Op } = require('sequelize');
const FocusSession = require('../models/FocusSession');
// Nếu CHƯA có 2 model sau thì comment 2 dòng này + phần "enrich" ở today()
const Task = require('../models/Task');
const Subject = require('../models/Subject');

/* ========= Helpers ========= */
function parseDateISO(s, def) {
  if (!s) return def;
  const d = new Date(s);
  return Number.isFinite(d.getTime()) ? d : def;
}
function startOfDay(d) { const x = new Date(d); x.setHours(0,0,0,0); return x; }
function endOfDay(d)   { const x = new Date(d); x.setHours(23,59,59,999); return x; }
function isoDay(d){ return d.toISOString().slice(0,10); }
function minutesBetween(a, b) {
  const ms = new Date(b) - new Date(a);
  return Math.max(1, Math.round(ms / 60000));
}

/* ========= 0) Xem phiên đang chạy =========
   GET /api/focus-sessions/running
*/
async function running(req, res) {
  try {
    const user_id = req.userData?.userId;
    if (!user_id) {
      console.warn('[focus][running] missing req.userData / token');
      return res.status(401).json({ message: 'Unauthorized' });
    }
    const open = await FocusSession.findOne({ where: { user_id, end_time: null } });
    return res.json(open || null);
  } catch (e) {
    console.error('[focus][running] error:', e);
    return res.status(500).json({ message: 'Failed to get running session', detail: e.message });
  }
}

/* ========= 1) Bắt đầu 1 phiên focus “đang chạy” =========
   POST /api/focus-sessions/start
   body: { task_id?, subject_id? }
   - Nếu đã có phiên mở => 409 + { running }
*/
// ... các import & helper giữ nguyên

async function start(req, res) {
  try {
    const user_id = req.userData?.userId;
    if (!user_id) return res.status(401).json({ message: 'Unauthorized' });

    const { task_id, subject_id } = req.body || {};
    const open = await FocusSession.findOne({ where: { user_id, end_time: null } });

    if (open) {
      const payload = open.get({ plain: true });
      console.warn('[focus][start] already running -> return 200', {
        session_id: payload.session_id,
        start_time: payload.start_time
      });
      // ⬇️ Trả về 200 + cờ alreadyRunning để FE biết là đang chạy sẵn
      return res.status(200).json({ ...payload, alreadyRunning: true });
    }

    const row = await FocusSession.create({
      user_id,
      task_id: task_id || null,
      subject_id: subject_id || null,
      start_time: new Date(),
      end_time: null,
      duration_minutes: null
    });

    return res.status(201).json({ ...row.get({ plain: true }), alreadyRunning: false });
  } catch (err) {
    console.error('[focus][start] error:', err);
    return res.status(500).json({ message: 'Failed to start session', detail: err.message });
  }
}


/* ========= 1.5) Restart =========
   POST /api/focus-sessions/restart
   body: { task_id?, subject_id? }
   - Nếu đang mở → đóng phiên cũ (tính phút) → mở phiên mới ngay
*/
async function restart(req, res) {
  try {
    const user_id = req.userData?.userId;
    if (!user_id) {
      console.warn('[focus][restart] missing req.userData / token');
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { task_id, subject_id } = req.body || {};
    const now = new Date();
    const open = await FocusSession.findOne({ where: { user_id, end_time: null } });

    let stopped = null;
    if (open) {
      const mins = minutesBetween(open.start_time, now);
      await open.update({ end_time: now, duration_minutes: mins });
      stopped = open;
      console.log('[focus][restart] stopped session:', { session_id: open.session_id, mins });
    }

    const started = await FocusSession.create({
      user_id,
      task_id: task_id || null,
      subject_id: subject_id || null,
      start_time: now,
      end_time: null,
      duration_minutes: null
    });
    console.log('[focus][restart] started session:', { session_id: started.session_id });

    return res.json({ stopped, started });
  } catch (e) {
    console.error('[focus][restart] error:', e);
    return res.status(500).json({ message: 'Failed to restart session', detail: e.message });
  }
}

/* ========= 2) Dừng phiên đang chạy =========
   POST /api/focus-sessions/stop
   body: { session_id }
*/
async function stop(req, res) {
  try {
    const user_id = req.userData?.userId;
    if (!user_id) {
      console.warn('[focus][stop] missing req.userData / token');
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { session_id } = req.body || {};
    if (!session_id) return res.status(400).json({ message: 'session_id is required' });

    const row = await FocusSession.findOne({ where: { session_id, user_id, end_time: null } });
    if (!row) return res.status(404).json({ message: 'No running session found.' });

    const end = new Date();
    const minutes = minutesBetween(row.start_time, end);

    await row.update({ end_time: end, duration_minutes: minutes });
    console.log('[focus][stop] stopped session:', { session_id: row.session_id, minutes });
    return res.json(row);
  } catch (err) {
    console.error('[focus][stop] error:', err);
    return res.status(500).json({ message: 'Failed to stop session', detail: err.message });
  }
}

/* ========= 3) Log 1 phiên đã biết start/end (ghi thủ công) =========
   POST /api/focus-sessions
   body: { start_time (ISO, required), end_time (ISO, optional), task_id?, subject_id? }
*/
async function store(req, res) {
  try {
    const user_id = req.userData?.userId;
    if (!user_id) {
      console.warn('[focus][store] missing req.userData / token');
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { start_time, end_time, task_id, subject_id } = req.body || {};
    if (!start_time) return res.status(400).json({ message: 'start_time is required' });

    const st = new Date(start_time);
    if (!Number.isFinite(st.getTime())) {
      return res.status(400).json({ message: 'start_time is invalid ISO date' });
    }

    let ed = null, duration_minutes = null;
    if (end_time) {
      ed = new Date(end_time);
      if (!Number.isFinite(ed.getTime()) || ed <= st) {
        return res.status(400).json({ message: 'end_time is invalid or not after start_time' });
      }
      duration_minutes = minutesBetween(st, ed);
    }

    const row = await FocusSession.create({
      user_id,
      task_id: task_id || null,
      subject_id: subject_id || null,
      start_time: st,
      end_time: ed,
      duration_minutes
    });

    console.log('[focus][store] created manual session:', { session_id: row.session_id, duration_minutes });
    return res.status(201).json(row);
  } catch (e) {
    console.error('[focus][store] error:', e);
    return res.status(500).json({ message: 'Failed to create focus session', detail: e.message });
  }
}

/* ========= 4) Danh sách phiên HÔM NAY (enrich tên task/subject nếu có) =========
   GET /api/focus-sessions/today
*/
async function today(req, res) {
  try {
    const user_id = req.userData?.userId;
    if (!user_id) {
      console.warn('[focus][today] missing req.userData / token');
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const start = startOfDay(new Date());
    const end   = endOfDay(new Date());

    const rows = await FocusSession.findAll({
      where: {
        user_id,
        start_time: { [Op.between]: [start, end] }
      },
      order: [['start_time','ASC']]
    });

    // --- Nếu chưa có model Task/Subject, comment toàn bộ đoạn enrich dưới ---
    const plain = rows.map(r => r.get({ plain: true }));
    const subjectIds = [...new Set(plain.map(x => x.subject_id).filter(Boolean))];
    const taskIds    = [...new Set(plain.map(x => x.task_id).filter(Boolean))];

    const [subjects, tasks] = await Promise.all([
      subjectIds.length ? Subject.findAll({
        where: { subject_id: { [Op.in]: subjectIds } },
        attributes: ['subject_id','subject_name']
      }) : [],
      taskIds.length ? Task.findAll({
        where: { task_id: { [Op.in]: taskIds } },
        attributes: ['task_id','task_title']
      }) : []
    ]);

    const subMap = new Map(subjects.map(s => [s.subject_id, s.subject_name]));
    const taskMap = new Map(tasks.map(t => [t.task_id, t.task_title]));

    const enriched = plain.map(s => ({
      ...s,
      subject_name: s.subject_id ? subMap.get(s.subject_id) || null : null,
      task_title:   s.task_id ? taskMap.get(s.task_id) || null : null
    }));

    return res.json(enriched);
  } catch (e) {
    console.error('[focus][today] error:', e);
    return res.status(500).json({ message: 'Failed to fetch today focus sessions', detail: e.message });
  }
}

/* ========= 5) Summary theo ngày/subject/task =========
   GET /api/focus-sessions/summary?from=&to=&groupBy=day|subject|task
*/
async function summary(req, res) {
  try {
    const user_id = req.userData?.userId;
    if (!user_id) {
      console.warn('[focus][summary] missing req.userData / token');
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const now = new Date();
    const defFrom = new Date(now.getTime() - 7*86400000); // mặc định 7 ngày
    const from = startOfDay(parseDateISO(req.query.from, defFrom));
    const to   = endOfDay(parseDateISO(req.query.to, now));
    const by = (req.query.groupBy || 'day').toLowerCase();

    const sessions = await FocusSession.findAll({
      where: {
        user_id,
        start_time: { [Op.gte]: from },
        end_time:   { [Op.lte]: to }
      },
      order: [['start_time', 'ASC']]
    });

    const map = new Map();
    for (const s of sessions) {
      const minutes = Number(
        s.duration_minutes ?? minutesBetween(s.start_time, s.end_time)
      );
      let key;
      if (by === 'subject') key = String(s.subject_id ?? 'null');
      else if (by === 'task') key = String(s.task_id ?? 'null');
      else key = isoDay(new Date(s.start_time));

      map.set(key, (map.get(key) || 0) + minutes);
    }

    let data;
    if (by === 'subject') {
      data = Array.from(map.entries()).map(([subject_id, minutes]) =>
        ({ subject_id: subject_id === 'null' ? null : Number(subject_id), minutes })
      );
    } else if (by === 'task') {
      data = Array.from(map.entries()).map(([task_id, minutes]) =>
        ({ task_id: task_id === 'null' ? null : Number(task_id), minutes })
      );
    } else {
      data = Array.from(map.entries()).map(([day, minutes]) => ({ day, minutes }))
                  .sort((a,b)=>a.day.localeCompare(b.day));
    }

    return res.json({ from: from.toISOString(), to: to.toISOString(), by, data });
  } catch (err) {
    console.error('[focus][summary] error:', err);
    return res.status(500).json({ message: 'Failed to summarize focus sessions', detail: err.message });
  }
}
// ... các import & helpers & các handler start/stop/store/today/summary ở trên

async function current(req, res) {
  try {
    const user_id = req.userData?.userId;
    if (!user_id) return res.status(401).json({ message: 'Unauthorized' });

    const open = await FocusSession.findOne({ where: { user_id, end_time: null } });
    return res.json(open ? open.get({ plain: true }) : null);
  } catch (e) {
    console.error('[focus][current] error:', e);
    return res.status(500).json({ message: 'Failed to get current session', detail: e.message });
  }
}

// Export đầy đủ (NHỚ thêm current)
//module.exports = { start, stop, store, today, summary, current };


/* ===== Export ===== */
/* ===== Export ===== */
module.exports = {
  start,
  stop,
  store,
  today,
  summary,
  current,   // ⬅️ phải có để /current hoạt động
  restart    // ⬅️ nếu bạn dùng nút Restart ở FE
  // running // ⬅️ chỉ export nếu bạn thực sự có route /running
};
