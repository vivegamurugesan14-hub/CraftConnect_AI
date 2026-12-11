import axios from 'axios';

const configuredBackendUrl = (import.meta.env.VITE_API_URL || '')
  .replace(/\/+$/, '')
  .replace(/\/api$/i, '');
const legacyApiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const legacyBackendUrl = /^https?:\/\//i.test(legacyApiBaseUrl)
  ? legacyApiBaseUrl.replace(/\/api$/i, '')
  : '';

export const API_BASE_URL = configuredBackendUrl
  ? `${configuredBackendUrl}/api`
  : legacyApiBaseUrl || '/api';
export const SOCKET_BASE_URL =
  import.meta.env.VITE_SOCKET_URL || configuredBackendUrl || legacyBackendUrl;

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'An unexpected network error occurred.';
    return Promise.reject(new Error(message));
  }
);

export default api;
