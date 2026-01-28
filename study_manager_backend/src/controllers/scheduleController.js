// src/controllers/scheduleController.js
const { Op } = require('sequelize');
const Class = require('../models/Class');
const ClassSchedule = require('../models/ClassSchedule');
const Subject = require('../models/Subject');

// --- Helpers ---
function addDays(d, n) { 
  const x = new Date(d); 
  x.setDate(x.getDate() + n); 
  return x; 
}

function dateForDayOfWeek(startMonday, dayOfWeek) {
  const offset = (Number(dayOfWeek) - 1); // 0..6
  return addDays(startMonday, offset);
}

// 1. Xem lịch tuần (Giữ nguyên logic cũ)
exports.week = async (req, res) => {
  try {
    const userId = req.userData.userId;

    // start = thứ Hai của tuần cần xem
    const start = req.query.start ? new Date(req.query.start) : (() => {
      const d = new Date();
      const wd = d.getDay(); // 0=CN .. 6=T7
      const diff = (wd === 0 ? -6 : 1 - wd); // lùi/vượt tới Thứ Hai
      return addDays(d, diff);
    })();

    // Lấy lịch
    const schedules = await ClassSchedule.findAll({
      include: [{
        model: Class,
        include: [{
          model: Subject,
          where: { user_id: userId }, // Lọc theo chủ sở hữu
        }]
      }],
      order: [['day_of_week', 'ASC'], ['start_time', 'ASC']]
    });

    // Gom theo ngày
    const byDay = {};
    for (const s of schedules) {
      const actualDate = dateForDayOfWeek(start, s.day_of_week);
      const key = actualDate.toISOString().slice(0, 10);
      if (!byDay[key]) byDay[key] = [];

      const subj = s.Class?.Subject || {};
      const subjName = subj.subject_name || subj.name || null;

      byDay[key].push({
        schedule_id: s.schedule_id, // Thêm ID để tiện xóa/sửa
        class_id: s.Class.class_id,
        subject_id: s.Class.subject_id,
        subject_name: subjName,
        day_of_week: s.day_of_week,
        date: key,
        start_time: s.start_time,
        end_time: s.end_time,
        room: s.Class.room_number || null,
        class_type: s.Class.class_type || null,
        teacher_name: s.Class.teacher_name || null,
      });
    }

    return res.json({ start: start.toISOString().slice(0,10), days: byDay });
  } catch (err) {
    console.error('[schedule][week] error:', err);
    return res.status(500).json({ message: 'Failed to load weekly schedule', error: err.message });
  }
};

// 2. Tạo Lịch Học Mới (Thêm vào để hỗ trợ đồng bộ)
exports.createClass = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const { 
      subject_id, 
      class_type, 
      room_number, 
      teacher_name, 
      day_of_week, 
      start_time, 
      end_time 
    } = req.body;

    // Validate cơ bản
    if (!subject_id || !day_of_week || !start_time || !end_time) {
      return res.status(400).json({ message: 'Thiếu thông tin bắt buộc (subject_id, day, time)' });
    }

    // Kiểm tra môn học có thuộc về user không
    const subject = await Subject.findOne({ where: { subject_id, user_id } });
    if (!subject) {
      return res.status(404).json({ message: 'Môn học không tồn tại hoặc không thuộc về bạn' });
    }

    // Bước 1: Tạo Class
    const newClass = await Class.create({
      subject_id,
      class_type,
      room_number,
      teacher_name
    });

    // Bước 2: Tạo Schedule gắn với Class đó
    const newSchedule = await ClassSchedule.create({
      class_id: newClass.class_id,
      day_of_week,
      start_time,
      end_time
    });

    // --- SOCKET.IO EMIT ---
    // Báo cho App biết là có lịch mới -> App tự reload lịch tuần
    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'SCHEDULE',
        action: 'CREATE',
        data: { ...newClass.get({ plain: true }), schedule: newSchedule }
      });
    }
    // ----------------------

    return res.status(201).json({ 
      message: 'Tạo lịch thành công', 
      class: newClass, 
      schedule: newSchedule 
    });

  } catch (err) {
    console.error('[schedule][create] error:', err);
    return res.status(500).json({ message: 'Lỗi khi tạo lịch học', error: err.message });
  }
};

// 3. Xóa Lịch Học (Thêm vào để hỗ trợ đồng bộ)
exports.deleteClass = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const { classId } = req.params;

    // Tìm Class và check quyền (qua Subject)
    const cls = await Class.findOne({
      where: { class_id: classId },
      include: [{
        model: Subject,
        where: { user_id } // Chỉ xóa được nếu môn học thuộc user này
      }]
    });

    if (!cls) {
      return res.status(404).json({ message: 'Lớp học không tồn tại hoặc không thuộc về bạn' });
    }

    // Xóa Class (Cascade sẽ tự xóa ClassSchedule nếu DB cấu hình đúng, 
    // nhưng để chắc chắn ta xóa Schedule trước hoặc dùng transaction. 
    // Ở đây giả định xóa Class sẽ xóa schedule hoặc ta xóa thủ công)
    await ClassSchedule.destroy({ where: { class_id: classId } });
    await cls.destroy();

    // --- SOCKET.IO EMIT ---
    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'SCHEDULE',
        action: 'DELETE',
        data: { class_id: classId }
      });
    }
    // ----------------------

    return res.status(204).send();
  } catch (err) {
    console.error('[schedule][delete] error:', err);
    return res.status(500).json({ message: 'Lỗi khi xóa lịch học', error: err.message });
  }
};