import { api } from './api.js';

export const listReminders = async (params = {}) => {
  const response = await api.get('/reminders', { params });
  return response.data.data;
};

export const getReminder = async (id) => {
  const response = await api.get(`/reminders/${id}`);
  return response.data.data.reminder;
};

export const createReminder = async (payload) => {
  const response = await api.post('/reminders', payload);
  return response.data.data.reminder;
};

export const updateReminder = async (id, payload) => {
  const response = await api.patch(`/reminders/${id}`, payload);
  return response.data.data.reminder;
};

export const deleteReminder = async (id) => {
  const response = await api.delete(`/reminders/${id}`);
  return response.data.data;
};
