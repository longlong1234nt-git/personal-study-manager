const AcademicYear = require('../models/AcademicYear');

// Tạo năm học mới
exports.createAcademicYear = async (req, res) => {
  try {
    const { year_name, start_date, end_date } = req.body;
    const newYear = await AcademicYear.create({
      year_name,
      start_date,
      end_date,
      user_id: req.userData.userId
    });
    res.status(201).json(newYear);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Lấy tất cả năm học của người dùng
exports.getAcademicYears = async (req, res) => {
  try {
    const years = await AcademicYear.findAll({ where: { user_id: req.userData.userId } });
    res.status(200).json(years);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};