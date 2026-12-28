import { api } from './api.js';

export const listJournalEntries = async (params = {}) => {
  const response = await api.get('/journal', { params });
  return response.data.data;
};

export const getJournalEntry = async (id) => {
  const response = await api.get(`/journal/${id}`);
  return response.data.data.entry;
};

export const createJournalEntry = async (payload) => {
  const response = await api.post('/journal', payload);
  return response.data.data.entry;
};

export const updateJournalEntry = async (id, payload) => {
  const response = await api.patch(`/journal/${id}`, payload);
  return response.data.data.entry;
};

export const deleteJournalEntry = async (id) => {
  const response = await api.delete(`/journal/${id}`);
  return response.data.data;
};
