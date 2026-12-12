import apiClient from './apiClient.js';

/**
 * Placeholder complaint API service.
 * Endpoints are scaffolded on the backend and will be implemented next.
 */
export async function getComplaints() {
  const response = await apiClient.get('/complaints');
  return response.data;
}

export async function submitComplaint(payload) {
  const response = await apiClient.post('/complaints', payload);
  return response.data;
}
