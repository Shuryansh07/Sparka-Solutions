import axios from 'axios';
import { API_BASE } from './base';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

// Normalizes every failure to { message, details, status } so UI code has one shape to handle.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status ?? 0;
    const body = error.response?.data;
    const message =
      body?.error ||
      (status === 0
        ? 'We could not reach Sparka right now. Check your connection and try again.'
        : 'Something went wrong. Please try again.');
    return Promise.reject({ message, details: body?.details || {}, status });
  }
);
