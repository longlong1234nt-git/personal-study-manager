const Reward = require('../models/Reward');
const User = require('../models/User');

// 1. Lấy danh sách phần thưởng
exports.getRewards = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    // Lấy tất cả phần thưởng của user đó, sắp xếp cái mới nhất lên đầu
    const rewards = await Reward.findAll({ 
      where: { user_id },
      order: [['created_at', 'DESC']]
    });
    res.json(rewards);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// 2. Tạo phần thưởng mới (Chỉ dành cho Phụ huynh)
exports.createReward = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const { title, cost } = req.body;

    const newReward = await Reward.create({
      user_id,
      title,
      cost,
      status: 'available'
    });

    res.json(newReward);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// 3. Học sinh đổi quà (Redeem)
exports.redeemReward = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const { reward_id } = req.params;

    // Tìm phần thưởng và User
    const reward = await Reward.findOne({ where: { reward_id, user_id } });
    const user = await User.findByPk(user_id);

    if (!reward || reward.status !== 'available') {
      return res.status(400).json({ message: 'Phần thưởng không khả dụng' });
    }

    if (user.points < reward.cost) {
      return res.status(400).json({ message: 'Không đủ điểm để đổi quà này!' });
    }

    // Trừ điểm user và cập nhật trạng thái reward
    await user.decrement('points', { by: reward.cost });
    await reward.update({ status: 'pending' });

    res.json({ message: 'Đổi quà thành công! Chờ phụ huynh duyệt.', reward });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// 4. Phụ huynh duyệt hoặc từ chối (Approve/Reject)
exports.approveReward = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const { reward_id } = req.params;
    const { action } = req.body; // 'approve' hoặc 'reject'

    const reward = await Reward.findOne({ where: { reward_id, user_id } });

    if (!reward || reward.status !== 'pending') {
      return res.status(400).json({ message: 'Phần thưởng này không ở trạng thái chờ duyệt' });
    }

    if (action === 'approve') {
      await reward.update({ status: 'approved' });
      res.json({ message: 'Đã duyệt phần thưởng!' });
    } else if (action === 'reject') {
      // Nếu từ chối, phải trả lại điểm cho con
      const user = await User.findByPk(user_id);
      await user.increment('points', { by: reward.cost });
      await reward.update({ status: 'available' }); // Quay về trạng thái có sẵn
      res.json({ message: 'Đã từ chối và hoàn lại điểm.' });
    } else {
      res.status(400).json({ message: 'Hành động không hợp lệ' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
exports.deleteReward = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const { reward_id } = req.params;

    // Chỉ cho phép xóa phần thưởng do chính mình tạo
    const deleted = await Reward.destroy({
      where: { reward_id, user_id }
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Không tìm thấy phần thưởng hoặc bạn không có quyền xóa.' });
    }

    res.json({ message: 'Đã xóa phần thưởng thành công!' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};