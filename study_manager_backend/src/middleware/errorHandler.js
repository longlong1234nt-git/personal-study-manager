// Middleware này có 4 tham số đặc biệt (err, req, res, next)
const errorHandler = (err, req, res, next) => {
  console.error(err.stack); // Ghi lại lỗi ra console để debug

  // bị lỗi gì cx trả về Mặc định lỗi là 500 - Internal Server Error
  const statusCode = res.statusCode ? res.statusCode : 500;

  res.status(statusCode).json({
    message: err.message,
    // Chỉ hiển thị stack trace khi ở môi trường development
    stack: process.env.NODE_ENV === 'development' ? err.stack : null
  });
};

module.exports = errorHandler;