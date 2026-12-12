import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage, isFirebaseConfigured } from '../firebase/firebaseConfig.js';
import api from './api.js';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Upload an optional complaint photo to Firebase Storage after MIME and size validation.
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
