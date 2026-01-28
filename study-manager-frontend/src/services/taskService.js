import apiClient from './apiClient';

/**
 * GIỮ NGUYÊN: Lấy danh sách công việc (trả về Axios Response),
 * để không làm vỡ code cũ đang dùng response.data.
 * Hỗ trợ query: { from, to, q, subject_id, page, limit }
 */
export const getTasks = (params = {}) => {
  return apiClient.get('/tasks', { params });
};

/**
 * MỚI: Luôn trả về MẢNG tasks (unwrap từ response)
 * Dùng cho UI cần .map() (ví dụ DashboardPage, TodayDashboard).
 */
export const getTasksList = async (params = {}) => {
  const res = await getTasks(params);
  const payload = res?.data;
  return Array.isArray(payload) ? payload : (payload?.data ?? []);
};

/**
 * (Tuỳ chọn) MỚI: Trả về { data, pagination } đã chuẩn hoá,
 * dù backend trả mảng trực tiếp hay { data, pagination }.
 */
export const getTasksPage = async (params = {}) => {
  const res = await getTasks(params);
  const payload = res?.data;
  if (Array.isArray(payload)) {
    return { data: payload, pagination: null };
  }
  return {
    data: payload?.data ?? [],
    pagination: payload?.pagination ?? null,
  };
};

/** Lấy chi tiết 1 công việc */
export const getTaskById = (id) => {
  return apiClient.get(`/tasks/${id}`);
};

/** Tạo công việc mới */
export const createTask = (taskData) => {
  return apiClient.post('/tasks', taskData);
};

/** Cập nhật công việc */
export const updateTask = (id, taskData) => {
  return apiClient.put(`/tasks/${id}`, taskData);
};

/** Xóa công việc */
export const deleteTask = (id) => {
  return apiClient.delete(`/tasks/${id}`);
};

/* ===================== TAGS cho TASK (sử dụng tagRoutes mới) ===================== */

/**
 * Gắn một tag vào task.
 * Backend: POST /api/tags/task/:taskId/attach  body: { tag_id }
 */
export const attachTagToTask = (taskId, tagId) => {
  return apiClient.post(`/tags/task/${taskId}/attach`, { tag_id: tagId });
};

/**
 * Tháo một tag khỏi task.
 * Backend: DELETE /api/tags/task/:taskId/detach/:tagId
 */
export const detachTagFromTask = (taskId, tagId) => {
  return apiClient.delete(`/tags/task/${taskId}/detach/${tagId}`);
};

/**
 * Lấy danh sách tag đang gắn trên một task.
 * Backend: GET /api/tags/task/:taskId/tags
 */
export const getTagsForTask = (taskId) => {
  return apiClient.get(`/tags/task/${taskId}/tags`);
};
