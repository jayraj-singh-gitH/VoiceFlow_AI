import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

export const api = axios.create({
  baseURL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const extractApiError = (error, fallbackMessage = 'Something went wrong. Please try again.') => {
  return error?.response?.data?.message || error?.message || fallbackMessage;
};

export const extractApiFieldErrors = (error) => {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return list.reduce((acc, item) => {
    if (item?.field && item?.message && !acc[item.field]) {
      acc[item.field] = item.message;
    }
    return acc;
  }, {});
};

export const fetchHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};

export const registerAccount = async (payload) => {
  const response = await api.post('/auth/register', payload);
  return response.data;
};

export const loginAccount = async (payload) => {
  const response = await api.post('/auth/login', payload);
  return response.data;
};

export const logoutAccount = async () => {
  const response = await api.post('/auth/logout');
  return response.data;
};

export const fetchCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};
