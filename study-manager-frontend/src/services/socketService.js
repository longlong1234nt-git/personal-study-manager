// src/services/socketService.js
import { io } from 'socket.io-client';

// Đảm bảo URL này đúng với PORT backend của bạn (3000)
const SOCKET_URL = 'http://localhost:3000'; 

export const socket = io(SOCKET_URL, {
  autoConnect: false, // Quan trọng: không tự kết nối để tránh lỗi auth
  transports: ['websocket'], // Khuyên dùng: ép buộc dùng websocket để nhanh hơn
});

export const connectSocket = (userId) => {
  if (!socket.connected) {
    socket.auth = { userId }; // (Tuỳ chọn) Gửi kèm userId nếu cần auth nâng cao
    socket.connect();
    socket.emit('join_room', userId);
  }
};

export const disconnectSocket = () => {
  if (socket.connected) {
    socket.disconnect();
  }
};