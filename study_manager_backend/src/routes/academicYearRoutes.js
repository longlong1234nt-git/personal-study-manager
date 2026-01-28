const express = require('express');
const router = express.Router();
const academicYearController = require('../controllers/academicYearController');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware); // Áp dụng bảo vệ cho tất cả các route bên dưới

router.post('/', academicYearController.createAcademicYear);
router.get('/', academicYearController.getAcademicYears);

module.exports = router;