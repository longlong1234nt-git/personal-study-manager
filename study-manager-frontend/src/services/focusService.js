import apiClient from './apiClient';

// --- Today list ---
export const getCurrent   = () => apiClient.get('/focus-sessions/current');
export const getTodaySessions = () => apiClient.get('/focus-sessions/today');
// alias cho code cũ
export const listToday = getTodaySessions;

// --- Running / Start / Restart / Stop ---
export const getRunning = () => apiClient.get('/focus-sessions/running');

export const startSession = (payload = {}) =>
  apiClient.post('/focus-sessions/start', payload); // { task_id?, subject_id? }

export const restartSession = (payload = {}) =>
  apiClient.post('/focus-sessions/restart', payload); // { task_id?, subject_id? }

export const stopSession = (session_id) =>
  apiClient.post('/focus-sessions/stop', { session_id });

// --- Ghi thủ công 1 phiên ---
export const logSession = (payload) =>
  apiClient.post('/focus-sessions', payload); // { start_time, end_time, task_id?, subject_id? }

// --- Thống kê ---
export const getSummary = (params = {}) =>
  apiClient.get('/focus-sessions/summary', { params });
