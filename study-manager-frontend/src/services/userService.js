import apiClient from './apiClient';

// Lấy thông tin hồ sơ
export const getProfile = async () => {
  const response = await apiClient.get('/users/profile');
  return response.data;
};

// Cập nhật thông tin hồ sơ
export const updateProfile = async (data) => {
  const response = await apiClient.put('/users/profile', data);
  return response.data;
};
export const updateParentPin = async (pin) => {
  const response = await apiClient.put('/users/parent-pin', { pin });
  return response.data;
};

export const verifyParentPin = async (pin) => {
  const response = await apiClient.post('/users/verify-pin', { pin });
  return response.data;
};
export const getActivityLogs = async () => {
  const response = await apiClient.get('/logs');
  return response.data;
};