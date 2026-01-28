import apiClient from './apiClient';

export const getCalendarByRange = async (from, to) => {
  const { data } = await apiClient.get('/calendar', { params: { from, to } });
  return data?.events || [];
};

export const getCalendarWeek = async (dateISO) => {
  const { data } = await apiClient.get('/calendar/week', { params: { date: dateISO } });
  return data?.events || [];
};

export const getCalendarDay = async (dateISO) => {
  const { data } = await apiClient.get(`/calendar/day/${dateISO}`);
  return data?.events || [];
};
