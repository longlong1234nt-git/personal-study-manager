// src/stores/authStore.js
import { create } from 'zustand';
import { jwtDecode } from 'jwt-decode'; // 1. Import thư viện này

// Helper: Giải mã token an toàn
const getUserFromToken = (token) => {
  if (!token) return null;
  try {
    return jwtDecode(token); // Trả về { userId, email, role, ... }
  } catch (error) {
    console.error("Invalid token:", error);
    return null;
  }
};

const useAuthStore = create((set) => ({
  // 2. Khi F5: Lấy token từ LocalStorage VÀ giải mã ngay lập tức để có user
  token: localStorage.getItem('token') || null,
  user: getUserFromToken(localStorage.getItem('token')),
  
  isParentMode: false, // Mặc định là False (Chế độ học sinh)
  
  // Hàm bật chế độ phụ huynh
  enableParentMode: () => set({ isParentMode: true }),
  
  // Hàm tắt chế độ phụ huynh (Về lại chế độ con)
  disableParentMode: () => set({ isParentMode: false }),
  
  login: (payload) => {
    // Cho phép login('abc') hoặc login({ token:'abc' })
    const token = typeof payload === 'string' ? payload : payload?.token;
    
    if (!token) return;

    localStorage.setItem('token', token);
    
    // 3. Khi Login: Giải mã token để lấy user info thay vì chờ server gửi
    const user = getUserFromToken(token);
    
    set({ token, user });
  },

  logout: () => {
    localStorage.removeItem('token');
    set({ token: null, user: null });
  },
}));

export default useAuthStore;