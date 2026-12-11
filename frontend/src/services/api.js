import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5050/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem('issueflow-token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore storage errors
  }
  return config;
});

api.interceptors.response.use(
  (response) => response.data?.data ?? response.data,
  (error) => {
    const status = error.response?.status;
    const payload = error.response?.data?.error;
    const message =
      payload?.message || error.message || 'Network error while communicating with server.';

    if (status === 401 && !error.config?.url?.includes('/auth/login')) {
      try {
        localStorage.removeItem('issueflow-token');
      } catch {
        // ignore
      }
    }

    return Promise.reject({
      status,
      message,
      details: payload?.details || [],
    });
  }
);
