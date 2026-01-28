import apiClient from './apiClient';

// Lấy danh sách phần thưởng
export const getRewards = async () => {
  const response = await apiClient.get('/rewards');
  return response.data;
};

// Tạo phần thưởng mới (Phụ huynh)
export const createReward = async (data) => {
  const response = await apiClient.post('/rewards', data);
  return response.data;
};

// Đổi quà (Học sinh)
export const redeemReward = async (reward_id) => {
  const response = await apiClient.post(`/rewards/${reward_id}/redeem`);
  return response.data;
};

// Duyệt/Từ chối quà (Phụ huynh)
export const approveReward = async (reward_id, action) => {
  // action: 'approve' hoặc 'reject'
  const response = await apiClient.put(`/rewards/${reward_id}/approve`, { action });
  return response.data;
};
export const deleteReward = async (reward_id) => {
  const response = await apiClient.delete(`/rewards/${reward_id}`);
  return response.data;
};