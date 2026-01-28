const Note = require('../models/Note');
const Task = require('../models/Task'); // Import Task model để kiểm tra quyền sở hữu

// Tạo ghi chú mới cho một task
exports.createNoteForTask = async (req, res) => {
  try {
    const { taskId } = req.params; // Lấy taskId từ URL
    const { note_content } = req.body;
    const user_id = req.userData.userId;

    // Kiểm tra xem task này có thực sự thuộc về người dùng đang đăng nhập không
    const task = await Task.findOne({ where: { task_id: taskId, user_id } });
    if (!task) {
      return res.status(404).json({ message: "Task not found or you don't have permission." });
    }

    const newNote = await Note.create({
      task_id: taskId,
      user_id,
      note_content
    });
    res.status(201).json(newNote);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Lấy tất cả ghi chú của một task
exports.getNotesForTask = async (req, res) => {
  try {
    const { taskId } = req.params;
    const user_id = req.userData.userId;

    // Tương tự, kiểm tra quyền sở hữu task trước khi lấy notes
    const task = await Task.findOne({ where: { task_id: taskId, user_id } });
    if (!task) {
      return res.status(404).json({ message: "Task not found or you don't have permission." });
    }

    const notes = await Note.findAll({ where: { task_id: taskId, user_id } });
    res.status(200).json(notes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};