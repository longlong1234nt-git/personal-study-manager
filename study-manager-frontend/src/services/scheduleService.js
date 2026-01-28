// src/services/scheduleService.js
import apiClient from './apiClient';

/**
 * Lấy thời khóa biểu theo tuần.
 * @param {string} startISO - Ngày bắt đầu tuần dạng YYYY-MM-DD (ví dụ: '2025-11-03')
 * Backend: GET /api/schedule/week?start=YYYY-MM-DD
 */
export const getWeekSchedule = (startISO) =>
  apiClient.get('/schedule/week', { params: { start: startISO } });

/** (tuỳ chọn) helper next/prev tuần nếu bạn cần */
export const getNextWeekStart = (startISO) => {
  const d = new Date(startISO);
  d.setDate(d.getDate() + 7);
  return d.toISOString().slice(0, 10);
};
export const getPrevWeekStart = (startISO) => {
  const d = new Date(startISO);
  d.setDate(d.getDate() - 7);
  return d.toISOString().slice(0, 10);
};
