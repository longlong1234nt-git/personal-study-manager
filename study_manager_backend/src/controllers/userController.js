// src/controllers/userController.js
const bcrypt = require('bcrypt');
const User = require('../models/User');

// Lấy thông tin hồ sơ
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findByPk(req.userData.userId, {
      // Bỏ dòng attributes nếu bạn muốn lấy tất cả. 
      // Hoặc nếu bạn liệt kê, HÃY NHỚ THÊM 'points' VÀO.
      attributes: ['user_id', 'username', 'email', 'fullname', 'phone', 'gender', 'birthdate', 'avatar', 'points', 'parent_pin'] 
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Cập nhật hồ sơ
exports.updateProfile = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    // Sử dụng let thay vì const để có thể thay đổi giá trị biến
    let { fullname, gender, birthdate, phone, avatar } = req.body;

    // --- XỬ LÝ DỮ LIỆU ĐẦU VÀO (QUAN TRỌNG) ---
    
    // 1. Xử lý số điện thoại: 
    // Nếu client gửi lên chuỗi rỗng "", chuyển thành null để không bị lỗi validate
    if (phone === '') {
      phone = null;
    }

    // 2. Xử lý giới tính:
    // Đồng bộ dữ liệu về tiếng Việt nếu Frontend gửi tiếng Anh (để khớp với Model cũ hoặc giữ data nhất quán)
    if (gender === 'male') gender = 'Nam';
    if (gender === 'female') gender = 'Nữ';
    if (gender === 'other') gender = 'Khác';

    // 3. Xử lý ngày sinh:
    // Nếu ngày sinh là chuỗi rỗng, chuyển về null để tránh lỗi định dạng Date
    if (birthdate === '') {
      birthdate = null;
    }

    // -------------------------------------------

    // Cập nhật vào DB
    await User.update({ 
      fullname, 
      gender, 
      birthdate,
      phone, 
      avatar 
    }, { where: { user_id } });

    // Lấy lại thông tin đã cập nhật
    const updatedUser = await User.findByPk(user_id, {
      attributes: { exclude: ['password_hash', 'password_reset_token', 'password_reset_expires'] }
    });

    // Bắn socket thông báo cập nhật (nếu có)
    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', { 
        type: 'PROFILE', 
        data: updatedUser 
      });
    }

    res.json(updatedUser);

  } catch (error) {
    console.error("Update profile error:", error);

    // --- Bắt lỗi validation của Sequelize ---
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ 
        message: 'Dữ liệu không hợp lệ', 
        errors: error.errors.map(e => e.message) // Trả về chi tiết lỗi
      });
    }

    res.status(500).json({ error: error.message });
  }
};
// 1. Hàm cài đặt hoặc đổi mã PIN
exports.updateParentPin = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const { pin } = req.body; // PIN dạng chuỗi 4-6 số, ví dụ "123456"

    if (!pin || pin.length < 4 || pin.length > 6) {
      return res.status(400).json({ message: 'Mã PIN phải từ 4 đến 6 số' });
    }

    // Mã hóa PIN trước khi lưu (giống password)
    const salt = await bcrypt.genSalt(10);
    const hashedPin = await bcrypt.hash(pin, salt);

    await User.update({ parent_pin: hashedPin }, { where: { user_id } });

    res.json({ message: 'Cài đặt mã PIN phụ huynh thành công!' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// 2. Hàm xác thực mã PIN (để vào chế độ phụ huynh)
exports.verifyParentPin = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const { pin } = req.body;

    const user = await User.findByPk(user_id);
    if (!user || !user.parent_pin) {
      return res.status(400).json({ message: 'Chưa thiết lập mã PIN' });
    }

    // So sánh PIN nhập vào với PIN trong DB
    const isMatch = await bcrypt.compare(pin, user.parent_pin);
    if (!isMatch) {
      return res.status(401).json({ message: 'Mã PIN không đúng' });
    }

    // Nếu đúng, trả về success (Frontend sẽ dựa vào đây để chuyển chế độ)
    res.json({ success: true, message: 'Xác thực thành công' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};