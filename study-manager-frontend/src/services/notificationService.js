// src/services/notificationService.js
import axios from 'axios';

const API = 'http://localhost:3000/api';

export async function getNotifications(windowDays = 7) {
  const token = localStorage.getItem('token');
  const { data } = await axios.get(`${API}/notifications`, {
    params: { windowDays },
    headers: { Authorization: `Bearer ${token}` },
  });
  return data; // { now, windowDays, items: [...] }
}
