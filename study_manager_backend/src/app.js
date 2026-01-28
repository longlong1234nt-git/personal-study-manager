// src/app.js
// ===== Imports =====
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const sequelize = require('./config/database');

const swaggerUi = require('swagger-ui-express');
const swaggerSpecs = require('./config/swaggerConfig');

const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const subjectRoutes = require('./routes/subjectRoutes');
const academicYearRoutes = require('./routes/academicYearRoutes');
const examRoutes = require('./routes/examRoutes');
const deckRoutes = require('./routes/deckRoutes');
const flashcardRoutes = require('./routes/flashcardRoutes');
const tagRoutes = require('./routes/tagRoutes');
const userSettingRoutes = require('./routes/userSettingRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');
const calendarRoutes = require('./routes/calendarRoutes');
const focusRoutes = require('./routes/focusRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const userRoutes = require('./routes/userRoutes');
const rewardRoutes = require('./routes/rewardRoutes');
const logRoutes = require('./routes/logRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const documentRoutes = require('./routes/documentRoutes');

const errorHandler = require('./middleware/errorHandler');

// ===== App setup =====
const app = express();
const server = http.createServer(app); // Tạo HTTP Server từ Express App
const PORT = process.env.PORT || 3000;

// --- 1. CẤU HÌNH SOCKET.IO ---
const io = new Server(server, {
  cors: {
    origin: "*", // Cho phép mọi nguồn (Web, Mobile) kết nối
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

// --- 2. MIDDLEWARE SOCKET ---
// Giúp truy cập biến 'io' trong các Controller (req.io.emit...)
app.use((req, res, next) => {
  req.io = io;
  next();
});

// --- 3. LẮNG NGHE KẾT NỐI SOCKET ---
io.on('connection', (socket) => {
  console.log('⚡ Client connected:', socket.id);

  // Client (Flutter/React) gửi sự kiện 'join_room' kèm userId để vào phòng riêng
  socket.on('join_room', (userId) => {
    if (userId) {
      socket.join(`user_${userId}`);
      console.log(`User ${userId} joined room: user_${userId}`);
    }
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// ===== Middlewares =====
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*',
  credentials: false,
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ===== Health & Docs =====
app.get('/healthz', (req, res) => res.json({ ok: true }));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpecs, { explorer: true }));

// ===== API Routes =====
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/academic-years', academicYearRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/decks', deckRoutes);
app.use('/api/flashcards', flashcardRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/settings', userSettingRoutes);
app.use('/api/schedule', scheduleRoutes);
app.use('/api/focus-sessions', focusRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/rewards', rewardRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/documents', documentRoutes);
// QUAN TRỌNG: Mở quyền truy cập thư mục uploads để Frontend xem được file (nếu cần)
app.use('/uploads', express.static('uploads'));
// ===== Root (optional) =====

app.get('/', (req, res) => { res.send('Backend server is running!'); });

// ===== 404 & Error handler (đặt CUỐI CÙNG) =====
app.use((req, res) => res.status(404).json({ message: 'Not found' }));
app.use(errorHandler);

// ===== Start server =====
const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      console.warn('[WARN] JWT_SECRET chưa được cấu hình — hãy đặt trong .env');
    }
    await sequelize.authenticate();
    console.log('Database connected...');
    
    // --- 4. QUAN TRỌNG: DÙNG server.listen THAY VÌ app.listen ---
    server.listen(PORT,'0.0.0.0', () => console.log(`Server started on port ${PORT}`));
    
  } catch (err) {
    console.error('Unable to connect to the database:', err);
  }
};
startServer();

module.exports = app;