// src/controllers/taskController.js
const { Op } = require('sequelize');
const Task = require('../models/Task');
const Subject = require('../models/Subject');
const User = require('../models/User'); 
const ActivityLog = require('../models/ActivityLog'); // Import Model Nhật ký

// Helper: chuẩn hoá về 'YYYY-MM-DD' nếu có truyền due_date
function toDateOnly(input) {
  if (!input) return null;
  if (typeof input === 'string') return input.slice(0, 10);
  if (input instanceof Date) {
    const y = input.getFullYear();
    const m = String(input.getMonth() + 1).padStart(2, '0');
    const d = String(input.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return null;
}

// ================== Tạo task mới ==================
exports.createTask = async (req, res) => {
  const user_id = req.userData?.userId;
  try {
    if (!user_id) return res.status(401).json({ message: 'Missing auth' });

    const { task_title, task_description, due_date, subject_id } = req.body || {};

    if (!task_title || !task_title.trim()) {
      return res.status(400).json({ message: 'task_title là bắt buộc' });
    }

    const dueDateOnly = toDateOnly(due_date);

    let subjectIdToUse = null;
    if (subject_id != null && subject_id !== '') {
      const subject = await Subject.findOne({
        where: { subject_id, user_id }
      });
      if (!subject) {
        return res.status(400).json({ message: 'subject_id không hợp lệ hoặc không thuộc user hiện tại' });
      }
      subjectIdToUse = subject.subject_id;
    }

    const newTask = await Task.create({
      user_id,
      subject_id: subjectIdToUse,
      task_title: task_title.trim(),
      task_description: task_description || null,
      due_date: dueDateOnly,
      is_completed: false
    });

    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'TASK',
        action: 'CREATE',
        data: newTask
      });
    }

    return res.status(201).json(newTask);
  } catch (error) {
    console.error('[createTask] error:', error);
    return res.status(500).json({ message: 'Failed to create task', detail: error.message });
  }
};

// ============== Lấy danh sách tasks ==============
exports.getTasks = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const { subject_id, from, to, q } = req.query;
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '50', 10)));
    const offset = (page - 1) * limit;

    const where = { user_id };

    if (subject_id) where.subject_id = subject_id;
    if (from || to) {
      where.due_date = {
        ...(from ? { [Op.gte]: from } : {}),
        ...(to ? { [Op.lte]: to } : {})
      };
    }
    if (q && typeof q === 'string') {
      where.task_title = { [Op.iLike]: `%${q.trim()}%` };
    }

    const result = await Task.findAndCountAll({
      where,
      order: [
        ['due_date', 'ASC'],
        ['task_id', 'ASC']
      ],
      limit,
      offset
    });

    return res.json({
      data: result.rows,
      pagination: { page, limit, total: result.count }
    });
  } catch (error) {
    console.error('[getTasks] error:', error);
    return res.status(500).json({ error: error.message });
  }
};

// ============== Lấy 1 task theo id ==============
exports.getTaskById = async (req, res) => {
  try {
    const { taskId } = req.params;
    const user_id = req.userData.userId;

    const task = await Task.findOne({ where: { task_id: taskId, user_id } });
    if (!task) return res.status(404).json({ message: 'Not found' });

    return res.json(task);
  } catch (error) {
    console.error('[getTaskById] error:', error);
    return res.status(500).json({ error: error.message });
  }
};

// ============== Cập nhật task (CÓ LOGIC CỘNG ĐIỂM & GHI LOG) ==============
// ============== Cập nhật task (FIX LỖI CỘNG ĐIỂM) ==============
exports.updateTask = async (req, res) => {
  try {
    const { taskId } = req.params;
    const user_id = req.userData.userId;

    const patch = { ...req.body };
    delete patch.user_id;

    if (patch.due_date !== undefined) {
      patch.due_date = toDateOnly(patch.due_date);
    }

    // 1. Tìm task cũ
    const oldTask = await Task.findOne({ where: { task_id: taskId, user_id } });
    if (!oldTask) {
      return res.status(404).json({ message: 'Task not found or user not authorized' });
    }

    // --- CHUẨN HÓA BOOLEAN ---
    let newIsCompleted = undefined;
    if (patch.is_completed !== undefined) {
        newIsCompleted = String(patch.is_completed) === 'true' || patch.is_completed === true || patch.is_completed === 1;
        patch.is_completed = newIsCompleted;
    }
    // ------------------------

    // 2. Thực hiện Update
    await Task.update(patch, {
      where: { task_id: taskId, user_id }
    });

    // 3. LOGIC GAMIFICATION (CỘNG & TRỪ ĐIỂM)
    
    // TRƯỜNG HỢP A: Hoàn thành (Cộng điểm)
    // Từ "Chưa xong" -> "Xong"
    if (oldTask.is_completed === false && newIsCompleted === true) {
        console.log(`[GAMIFICATION] User ${user_id} completed Task ${taskId}. Adding 100 points.`);
        
        await User.increment({ points: 100 }, { where: { user_id } });

        try {
            await ActivityLog.create({
                user_id,
                action: 'Hoàn thành công việc',
                description: `Đã hoàn thành: "${oldTask.task_title}" (+100 điểm)`,
                created_at: new Date()
            });
        } catch (err) { console.error("Lỗi ghi log:", err.message); }
    }
    
    // TRƯỜNG HỢP B: Bỏ hoàn thành (Trừ điểm - Thu hồi)
    // Từ "Xong" -> "Chưa xong"
    else if (oldTask.is_completed === true && newIsCompleted === false) {
        console.log(`[GAMIFICATION] User ${user_id} un-completed Task ${taskId}. Subtracting 100 points.`);
        
        // Trừ 100 điểm
        await User.decrement({ points: 100 }, { where: { user_id } });

        // Ghi log thu hồi (để phụ huynh biết)
        try {
            await ActivityLog.create({
                user_id,
                action: 'Hoàn tác công việc',
                description: `Đã bỏ đánh dấu: "${oldTask.task_title}" (-100 điểm)`,
                created_at: new Date()
            });
        } catch (err) { console.error("Lỗi ghi log:", err.message); }
    }

    // 4. Lấy lại task mới
    const updatedTask = await Task.findOne({ where: { task_id: taskId, user_id } });

    // 5. Bắn Socket cập nhật UI
    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'TASK',
        action: 'UPDATE',
        data: updatedTask
      });
      
      // Bắn sự kiện cập nhật điểm (Cộng hoặc Trừ)
      if (oldTask.is_completed === false && newIsCompleted === true) {
         req.io.to(`user_${user_id}`).emit('points_updated', { added: 100, reason: 'completed' });
      } else if (oldTask.is_completed === true && newIsCompleted === false) {
         // Nếu trừ điểm thì gửi số âm
         req.io.to(`user_${user_id}`).emit('points_updated', { added: -100, reason: 'uncompleted' });
      }
    }

    return res.json(updatedTask);
  } catch (error) {
    console.error('[updateTask] error:', error);
    return res.status(500).json({ error: error.message });
  }
};

// ============== Xóa task ==============
exports.deleteTask = async (req, res) => {
  try {
    const { taskId } = req.params;
    const user_id = req.userData.userId;

    const deleted = await Task.destroy({ where: { task_id: taskId, user_id } });
    if (!deleted) {
      return res.status(404).json({ message: 'Task not found or user not authorized' });
    }

    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'TASK',
        action: 'DELETE',
        data: { task_id: taskId }
      });
    }

    return res.status(204).send();
  } catch (error) {
    console.error('[deleteTask] error:', error);
    return res.status(500).json({ error: error.message });
  }
};