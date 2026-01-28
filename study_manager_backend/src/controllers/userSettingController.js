const UserSetting = require('../models/UserSetting');

// Lấy cài đặt của người dùng hiện tại
exports.getSettings = async (req, res) => {
    try {
        const settings = await UserSetting.findOne({ where: { user_id: req.userData.userId } });
        if (settings) {
            res.status(200).json(settings);
        } else {
            // Nếu chưa có, trả về cài đặt mặc định
            res.status(200).json({
                user_id: req.userData.userId,
                theme: 'light',
                notifications_enabled: true
            });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Cập nhật hoặc Tạo cài đặt
exports.updateSettings = async (req, res) => {
    try {
        const user_id = req.userData.userId;
        const { theme, notifications_enabled } = req.body;

        // Upsert: Update nếu đã tồn tại, Insert nếu chưa có. Rất tiện lợi!
        const [settings, created] = await UserSetting.upsert({
            user_id,
            theme,
            notifications_enabled
        });

        res.status(200).json(settings);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};