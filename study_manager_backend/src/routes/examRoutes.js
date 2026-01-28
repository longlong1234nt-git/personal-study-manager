//src/routes/examRoutes.js
const express = require('express');
const router = express.Router();
const examController = require('../controllers/examController');
const authMiddleware = require('../middleware/auth');

// Bảo vệ toàn bộ routes
router.use(authMiddleware);

// Tạo kỳ thi mới
router.post('/', examController.createExam);

// Danh sách kỳ thi (có lọc & phân trang)
router.get('/', examController.getExams);

// Chi tiết kỳ thi
router.get('/:examId', examController.getExam);

// Cập nhật kỳ thi
router.put('/:examId', examController.updateExam);

// Xóa kỳ thi
router.delete('/:examId', examController.deleteExam);

module.exports = router;
