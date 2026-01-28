const express = require('express');
const router = express.Router();
const rewardController = require('../controllers/rewardController');
const authMiddleware = require('../middleware/auth.js'); // Middleware check token

router.use(authMiddleware); // Tất cả API dưới đều cần đăng nhập

router.get('/', rewardController.getRewards); // Lấy danh sách
router.post('/', rewardController.createReward); // Tạo mới (Phụ huynh)
router.post('/:reward_id/redeem', rewardController.redeemReward); // Đổi quà (Học sinh)
router.put('/:reward_id/approve', rewardController.approveReward); // Duyệt quà (Phụ huynh)
router.delete('/:reward_id', rewardController.deleteReward);
module.exports = router;