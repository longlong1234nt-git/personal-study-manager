// src/services/authService.js
import apiClient from './apiClient';

export const login = (email, password) => apiClient.post('/auth/login', { email, password });
export const register = (data) => apiClient.post('/auth/register', data);
export const forgotPassword = (identifier) => apiClient.post('/auth/forgot-password', { identifier });

export const resetPassword = (token, password) => {
  const safe = encodeURIComponent(String(token || '').trim());
  return apiClient.post(`/auth/reset-password/${safe}`, { password });
};
