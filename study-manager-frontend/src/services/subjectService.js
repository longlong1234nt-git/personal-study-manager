// src/services/subjectService.js
import apiClient from './apiClient';

/** Trả về mảng subjects (đã chuẩn hoá) */
export const getSubjects = async () => {
  const { data } = await apiClient.get('/subjects', {
    // cache-buster để luôn lấy data mới
    params: { _ts: Date.now() },
    headers: {
      'Cache-Control': 'no-cache',
      Pragma: 'no-cache',
    },
  });
  // BE đang trả mảng; fallback nếu sau này bọc {data, rows, items}
  return Array.isArray(data) ? data : (data?.data || data?.rows || data?.items || []);
};

/** Tạo mới 1 subject, trả về row vừa tạo */
export const createSubject = async (payload) => {
  const { data } = await apiClient.post('/subjects', payload);
  return data;
};

/** Cập nhật 1 subject, trả về row sau cập nhật */
export const updateSubject = async (id, payload) => {
  const { data } = await apiClient.put(`/subjects/${id}`, payload);
  return data;
};

/** Xoá 1 subject, trả về true nếu xoá ok */
export const deleteSubject = async (id) => {
  await apiClient.delete(`/subjects/${id}`);
  return true;
};

// (Tuỳ chọn) lấy chi tiết 1 subject
export const getSubjectById = async (id) => {
  const { data } = await apiClient.get(`/subjects/${id}`, {
    params: { _ts: Date.now() },
    headers: {
      'Cache-Control': 'no-cache',
      Pragma: 'no-cache',
    },
  });
  return data;
};
