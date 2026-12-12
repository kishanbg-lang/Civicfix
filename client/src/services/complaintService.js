import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage, isFirebaseConfigured } from '../firebase/firebaseConfig.js';
import apiClient from './apiClient.js';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Uploads an evidence photograph to Firebase Storage and returns its download URL.
 */
export async function uploadComplaintPhoto(file, userId) {
  if (!file) return null;

  if (!isFirebaseConfigured || !storage) {
    throw new Error(
      'Firebase Storage is not configured. Check VITE_FIREBASE_* variables in client/.env.'
    );
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Only JPEG, PNG, and WebP images are allowed.');
  }

  if (file.size > MAX_PHOTO_BYTES) {
    throw new Error('Image size must be 5 MB or smaller.');
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageRef = ref(
    storage,
    `complaints/${userId || 'anonymous'}/${Date.now()}_${safeName}`
  );
  const snapshot = await uploadBytes(storageRef, file, {
    contentType: file.type,
  });
  return getDownloadURL(snapshot.ref);
}

/**
 * POST /api/complaints
 * Submits a complaint; backend triggers Gemini AI analysis and persists to Firestore.
 */
export async function submitComplaint(payload) {
  const response = await apiClient.post('/complaints', payload);
  return response.data;
}

/**
 * GET /api/complaints/my
 * Lists complaints belonging to the authenticated citizen.
 */
export async function getMyComplaints() {
  const response = await apiClient.get('/complaints/my');
  return response.data;
}

/**
 * GET /api/complaints/:id
 * Fetches a single complaint (owner or admin).
 */
export async function getComplaintById(complaintId) {
  const response = await apiClient.get(`/complaints/${complaintId}`);
  return response.data;
}

/**
 * GET /api/admin/complaints
 * Admin-only: lists all complaints with optional query filters.
 */
export async function getAdminComplaints(filters = {}) {
  const params = {};
  if (filters.status) params.status = filters.status;
  if (filters.priority) params.priority = filters.priority;
  if (filters.category) params.category = filters.category;
  if (filters.department) params.department = filters.department;

  const response = await apiClient.get('/admin/complaints', { params });
  return response.data;
}

export const getAllComplaints = getAdminComplaints;

/**
 * PATCH /api/complaints/:id/status
 * Admin-only: updates status, priority, department, and appends statusHistory.
 */
export async function updateComplaintStatus(complaintId, payload) {
  const response = await apiClient.patch(
    `/complaints/${complaintId}/status`,
    payload
  );
  return response.data;
}

export async function assignDepartment(complaintId, currentStatus, department, note) {
  return updateComplaintStatus(complaintId, {
    status: currentStatus || 'In Review',
    department,
    note: note || `Assigned to ${department}.`,
  });
}

export async function updateComplaintPriority(complaintId, currentStatus, priority, note) {
  return updateComplaintStatus(complaintId, {
    status: currentStatus || 'In Review',
    priority,
    note: note || `Priority updated to ${priority}.`,
  });
}

/**
 * POST /api/ai/analyze-complaint
 * Runs Gemini AI analysis on complaint text without creating a complaint.
 */
export async function analyzeComplaintWithAI(payload) {
  const response = await apiClient.post('/ai/analyze-complaint', payload);
  return response.data;
}
