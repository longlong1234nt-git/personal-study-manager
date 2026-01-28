const ActivityLog = require('../models/ActivityLog.js');

exports.getLogs = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    // Lấy 50 hoạt động gần nhất
    const logs = await ActivityLog.findAll({
      where: { user_id },
      order: [['created_at', 'DESC']],
      limit: 50
    });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};