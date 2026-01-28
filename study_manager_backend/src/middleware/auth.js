// src/middleware/auth.js
const jwt = require('jsonwebtoken');

// Middleware xác thực JWT
module.exports = (req, res, next) => {
  try { 
    // 0) Kiểm tra cấu hình
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: 'Server misconfigured: JWT_SECRET is missing' });
    }

    // 1) Lấy token từ header Authorization: "Bearer <token>"
    //|| '': Đây là toán tử logic OR. Nó phòng hờ trường hợp client không gửi header
    //.startsWithKiểm tra xem chuỗi có bắt đầu bằng chữ "Bearer "
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No or invalid Authorization header' });
    }
    const token = authHeader.split(' ')[1];

    // 2) Xác minh token
    const decodedToken = jwt.verify(token, process.env.JWT_SECRET);

    // Dòng này bạn tự tạo ra một thuộc tính mới tên là userData
    // và gán thông tin vừa giải mã được vào đó.
    //    Để lát nữa khi request đi đến Controller,
    //  bạn có thể lấy req.userData.userId để biết ai đang thực hiện hành động này mà không cần giải mã lại.
    req.userData = decodedToken;

    // 4) Cho qua
    return next();
  } catch (error) {
    // Token thiếu/hết hạn/sai chữ ký → 401
    return res.status(401).json({ message: 'Authentication failed', detail: error.message });
  }
};
