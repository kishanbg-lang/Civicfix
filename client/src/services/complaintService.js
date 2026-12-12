import api from './api.js';

/**
 * Submit a new citizen complaint to POST /api/complaints.
 * Backend runs Gemini AI triage and persists the record in Firestore.
 */
export async function createComplaint(payload) {
  const response = await api.post('/complaints', payload);
  return response.data;
}

/**
 * Fetch complaints belonging to the authenticated citizen (GET /api/complaints/my).
 */
export async function getMyComplaints() {
  const response = await api.get('/complaints/my');
  return response.data;
}

/**
 * Fetch a single complaint by complaintId (GET /api/complaints/:id).
 */
export async function getComplaintById(complaintId) {
  const response = await api.get(`/complaints/${encodeURIComponent(complaintId)}`);
  return response.data;
}

/**
 * Run Gemini AI analysis via POST /api/ai/analyze-complaint.
 */
export async function analyzeComplaint(payload) {
  const response = await api.post('/ai/analyze-complaint', payload);
  return response.data;
}

/**
 * Admin: list all complaints with optional query filters (GET /api/admin/complaints).
 */
export async function getAdminComplaints(filters = {}) {
  const response = await api.get('/admin/complaints', { params: filters });
  return response.data;
}

/**
 * Admin: update complaint status, priority, department, and note (PATCH /api/complaints/:id/status).
 */
export async function updateComplaintStatus(complaintId, payload) {
  const response = await api.patch(
    `/complaints/${encodeURIComponent(complaintId)}/status`,
    payload
  );
  return response.data;
}

export const getComplaints = getMyComplaints;
export const submitComplaint = createComplaint;
