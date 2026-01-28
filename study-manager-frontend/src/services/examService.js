// src/services/examService.js
import apiClient from './apiClient';

// Chuẩn hoá mọi kiểu response {data:[...]} / {rows:[...]} / [...]
const normalizeList = (res) => {
  const raw = res?.data;
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.rows)) return raw.rows;
  if (Array.isArray(raw?.items)) return raw.items;
  return [];
};

export const getExams = async (params = {}) => {
  const res = await apiClient.get('/exams', { params });
  return normalizeList(res);
};

export const getExam = async (id) => {
  const res = await apiClient.get(`/exams/${id}`);
  return res?.data;
};

export const createExam = (payload) => apiClient.post('/exams', payload);
export const updateExam = (id, payload) => apiClient.put(`/exams/${id}`, payload);
export const deleteExam = (id) => apiClient.delete(`/exams/${id}`);
