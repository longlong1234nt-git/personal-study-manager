// src/services/apiClient.js
import axios from 'axios';

function pickToken() {
  // Hỗ trợ nhiều khoá để tránh lệch giữa FE/BE cũ
  return (
    localStorage.getItem('token') ||
    localStorage.getItem('access_token') ||
    sessionStorage.getItem('token') ||
    sessionStorage.getItem('access_token') ||
    ''
  );
}

function toBearer(t) {
  if (!t) return '';
  return t.startsWith('Bearer ') ? t : `Bearer ${t}`;
}

const apiClient = axios.create({
  baseURL: '/api',        // Vite proxy -> http://localhost:3000/api
  // withCredentials: true // chỉ bật nếu dùng cookie HttpOnly
  timeout: 20000,
});

apiClient.interceptors.request.use((config) => {
  // Gắn token (nếu có)
  const raw = pickToken();
  if (raw) {
    config.headers = config.headers || {};
    config.headers.Authorization = toBearer(raw);
  }

  // Chống cache cho GET (một lớp dự phòng nữa)
  if ((config.method || '').toLowerCase() === 'get') {
    config.headers = config.headers || {};
    config.headers['Cache-Control'] = 'no-cache';
    config.headers.Pragma = 'no-cache';

    // Nếu code ở nơi khác quên gắn _ts, mình tự gắn
    const params = new URLSearchParams(config.params || {});
    if (!params.has('_ts')) {
      params.set('_ts', Date.now().toString());
      config.params = Object.fromEntries(params.entries());
    }
  }

  // Mặc định JSON
  if (!config.headers?.Accept) config.headers = { ...(config.headers || {}), Accept: 'application/json' };
  if (
    ['post', 'put', 'patch'].includes((config.method || '').toLowerCase()) &&
    !config.headers['Content-Type']
  ) {
    config.headers['Content-Type'] = 'application/json';
  }

  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err?.response?.status;
    // Chỉ redirect khi 401 và không đang ở trang auth
    if (status === 401) {
      const path = window.location.pathname || '';
      const AUTH_PATHS = ['/login', '/register', '/auth/login', '/auth/register'];
      const isAuthPath = AUTH_PATHS.some((p) => path.startsWith(p));

      if (!isAuthPath) {
        // Không loop vô hạn
        try {
          // tuỳ bạn: có thể clear token cũ
          // localStorage.removeItem('token');
          // localStorage.removeItem('access_token');
        } catch {}
        window.location.replace('/login');
      }
    }
    return Promise.reject(err);
  }
);

export default apiClient;
