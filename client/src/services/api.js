import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const apiClient = axios.create({
  baseURL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function extractErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.code === 'ERR_NETWORK' || error?.message === 'Network Error') {
    return 'Unable to reach the CloudPulse backend API. Ensure the Express server is running and MongoDB is connected.';
  }
  if (error?.code === 'ECONNABORTED') {
    return 'The request timed out while waiting for the server.';
  }
  return error?.message || fallback;
}

export const healthApi = {
  check: () => apiClient.get('/health').then((r) => r.data),
};

export const dashboardApi = {
  getOverview: () => apiClient.get('/dashboard').then((r) => r.data.data),
};

export const servicesApi = {
  list: (params = {}) => apiClient.get('/services', { params }).then((r) => r.data.data),
  getById: (id) => apiClient.get(`/services/${id}`).then((r) => r.data.data),
  create: (payload) => apiClient.post('/services', payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/services/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/services/${id}`).then((r) => r.data),
};

export const dependenciesApi = {
  list: () => apiClient.get('/dependencies').then((r) => r.data.data),
  create: (payload) => apiClient.post('/dependencies', payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/dependencies/${id}`).then((r) => r.data),
};

export const graphApi = {
  get: () => apiClient.get('/graph').then((r) => r.data.data),
  loadDemo: () => apiClient.post('/demo').then((r) => r.data),
};

export const simulationsApi = {
  run: (failedServiceId) =>
    apiClient.post('/simulations', { failedServiceId }).then((r) => r.data),
  list: (params = {}) => apiClient.get('/simulations', { params }).then((r) => r.data.data),
  getById: (id) => apiClient.get(`/simulations/${id}`).then((r) => r.data.data),
  remove: (id) => apiClient.delete(`/simulations/${id}`).then((r) => r.data),
};
