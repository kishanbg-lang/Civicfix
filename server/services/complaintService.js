import { getFirestoreDb, FieldValue } from '../config/firebaseAdmin.js';
import { isGeminiConfigured } from '../config/gemini.js';
import { analyzeComplaint } from './geminiService.js';

const COMPLAINTS_COLLECTION = 'complaints';

export const VALID_STATUSES = [
  'Submitted',
  'Under Review',
  'In Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
];

export const VALID_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const DEFAULT_PRIORITY = 'Medium';
const DEFAULT_DEPARTMENT = 'General Administration';
const PENDING_ALERT_DAYS = 7;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MAX_DATA_URL_LENGTH = 700 * 1024;
const SAFE_IMAGE_DATA_URL = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const ALLOWED_IMAGE_EXTENSIONS = /\.(jpe?g|png|webp)$/i;
const FIREBASE_STORAGE_HOSTS = new Set([
  'firebasestorage.googleapis.com',
  'storage.googleapis.com',
]);

/**
 * Validates an optional Firebase Storage photoUrl and enforces citizen ownership.
 */
export function validatePhotoUrl(photoUrl, userId) {
  if (photoUrl === null || photoUrl === undefined || String(photoUrl).trim() === '') {
    return null;
  }

  const rawUrl = String(photoUrl).trim();
  if (rawUrl.startsWith('data:')) {
    if (!SAFE_IMAGE_DATA_URL.test(rawUrl)) {
      const err = new Error(
        'Unsupported photo format. Only JPEG, PNG, and WebP images are allowed.'
      );
      err.statusCode = 400;
      throw err;
    }
    if (rawUrl.length > MAX_DATA_URL_LENGTH) {
      const err = new Error(
        'Encoded photo exceeds the maximum allowed size for storage.'
      );
      err.statusCode = 400;
      throw err;
    }
    return rawUrl;
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    const err = new Error('Invalid photoUrl format.');
    err.statusCode = 400;
    throw err;
  }

  if (parsed.protocol !== 'https:' || !FIREBASE_STORAGE_HOSTS.has(parsed.hostname)) {
    const err = new Error(
      'photoUrl must be a valid HTTPS Firebase Storage URL.'
    );
    err.statusCode = 400;
    throw err;
  }

  let objectPath = '';
  if (parsed.hostname === 'firebasestorage.googleapis.com') {
    const match = parsed.pathname.match(/\/o\/(.+)$/);
    if (!match) {
      const err = new Error('Invalid Firebase Storage object path in photoUrl.');
      err.statusCode = 400;
      throw err;
    }
    objectPath = decodeURIComponent(match[1]);
  } else {
    objectPath = decodeURIComponent(parsed.pathname.replace(/^\/+[^/]+\//, ''));
  }

  if (!ALLOWED_IMAGE_EXTENSIONS.test(objectPath)) {
    const err = new Error(
      'Unsupported photo file type. Only JPEG, PNG, and WebP images are allowed.'
    );
    err.statusCode = 400;
    throw err;
  }

  if (!objectPath.startsWith(`complaints/${userId}/`)) {
    const err = new Error(
      'You do not have permission to attach a photo owned by another user.'
    );
    err.statusCode = 403;
    throw err;
  }

  return rawUrl;
}

function toIsoString(value) {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value.toDate === 'function') {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return null;
}

export function normalizeLocation(location) {
  if (!location) {
    return { address: '', lat: null, lng: null };
  }

  if (typeof location === 'string') {
    return { address: location.trim(), lat: null, lng: null };
  }

  const lat = Number(location.lat);
  const lng = Number(location.lng);

  return {
    address: String(location.address || '').trim(),
    lat: location.lat !== null && location.lat !== undefined && Number.isFinite(lat) ? lat : null,
    lng: location.lng !== null && location.lng !== undefined && Number.isFinite(lng) ? lng : null,
  };
}

export function computePendingAlert(data, nowMs = Date.now()) {
  const status = data?.status || 'Submitted';
  if (status === 'Resolved' || status === 'Rejected') {
    return {
      isOverdue: false,
      daysPending: 0,
      adminMessage: null,
      citizenMessage: null,
    };
  }

  const refIso = toIsoString(data?.updatedAt) || toIsoString(data?.createdAt);
  const refMs = refIso ? new Date(refIso).getTime() : Number.NaN;
  if (Number.isNaN(refMs)) {
    return {
      isOverdue: false,
      daysPending: 0,
      adminMessage: null,
      citizenMessage: null,
    };
  }

  const daysPending = Math.max(0, Math.floor((nowMs - refMs) / MS_PER_DAY));
  if (daysPending < PENDING_ALERT_DAYS) {
    return {
      isOverdue: false,
      daysPending,
      adminMessage: null,
      citizenMessage: null,
    };
  }

  return {
    isOverdue: true,
    daysPending,
    adminMessage: `Alert: Complaint has not progressed in ${daysPending} days.`,
    citizenMessage: `Pending Work Alert: Your complaint has not progressed in ${daysPending} days. The administrator has been notified about this pending work.`,
  };
}

export function serializeComplaint(data, fallbackId = null) {
  const createdAt = toIsoString(data.createdAt);
  const updatedAt = toIsoString(data.updatedAt);
  return {
    complaintId: data.complaintId || fallbackId,
    userId: data.userId,
    title: data.title,
    description: data.description,
    category: data.category,
    priority: data.priority,
    department: data.department,
    status: data.status,
    location: normalizeLocation(data.location),
    photoUrl: data.photoUrl || null,
    aiAnalysis: data.aiAnalysis || null,
    statusHistory: Array.isArray(data.statusHistory) ? data.statusHistory : [],
    pendingAlert: computePendingAlert({
      status: data.status,
      createdAt,
      updatedAt,
    }),
    createdAt,
    updatedAt,
  };
}

/**
 * Creates a new complaint in Firestore `complaints`.
 * Citizens cannot set status, priority, department, userId, aiAnalysis, or statusHistory.
 */
export async function createComplaint({
  user,
  title,
  description,
  category,
  location,
  photoUrl,
  db: dbOverride = null,
  analyzer = analyzeComplaint,
  geminiConfigured = isGeminiConfigured,
}) {
  if (!title || !String(title).trim()) {
    const err = new Error('Complaint title is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!description || !String(description).trim()) {
    const err = new Error('Complaint description is required.');
    err.statusCode = 400;
    throw err;
  }

  const cleanTitle = String(title).trim();
  const cleanDescription = String(description).trim();
  const cleanCategory = category ? String(category).trim() : '';
  const normalizedLocation = normalizeLocation(location);
  const cleanPhotoUrl = validatePhotoUrl(photoUrl, user.uid);

  let aiAnalysis = null;
  let assignedPriority = DEFAULT_PRIORITY;
  let assignedDepartment = DEFAULT_DEPARTMENT;
  let assignedCategory = cleanCategory || 'Other';

  if (geminiConfigured()) {
    try {
      aiAnalysis = await analyzer({
        title: cleanTitle,
        description: cleanDescription,
        category: cleanCategory,
        location: normalizedLocation,
        db: dbOverride,
      });
      assignedPriority = aiAnalysis.priority || DEFAULT_PRIORITY;
      assignedDepartment = aiAnalysis.department || DEFAULT_DEPARTMENT;
      assignedCategory = aiAnalysis.category || assignedCategory;
    } catch (aiErr) {
      console.warn('Gemini analysis skipped during complaint creation:', aiErr.message);
    }
  }

  const db = dbOverride || getFirestoreDb();
  const docRef = db.collection(COMPLAINTS_COLLECTION).doc();
  const nowIso = new Date().toISOString();

  const initialHistoryEntry = {
    status: 'Submitted',
    changedBy: user.uid,
    role: user.role || 'citizen',
    note: 'Complaint submitted by citizen.',
    timestamp: nowIso,
  };

  const documentData = {
    complaintId: docRef.id,
    userId: user.uid,
    title: cleanTitle,
    description: cleanDescription,
    category: assignedCategory,
    priority: assignedPriority,
    department: assignedDepartment,
    status: 'Submitted',
    location: normalizedLocation,
    photoUrl: cleanPhotoUrl,
    aiAnalysis,
    statusHistory: [initialHistoryEntry],
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  await docRef.set(documentData);

  return serializeComplaint({
    ...documentData,
    createdAt: nowIso,
    updatedAt: nowIso,
  });
}

/**
 * Returns complaints submitted by the given user, newest first, with optional pagination.
 */
export async function getMyComplaints(userId, optionsOrDb = {}, dbOverride = null) {
  const isDbLike = optionsOrDb && typeof optionsOrDb.collection === 'function';
  const options = isDbLike ? {} : optionsOrDb || {};
  const db = isDbLike ? optionsOrDb : dbOverride || getFirestoreDb();

  const snapshot = await db
    .collection(COMPLAINTS_COLLECTION)
    .where('userId', '==', userId)
    .get();

  const complaints = snapshot.docs.map((doc) =>
    serializeComplaint(doc.data(), doc.id)
  );

  complaints.sort((a, b) =>
    (b.createdAt || '').localeCompare(a.createdAt || '')
  );

  const total = complaints.length;
  const hasPagination =
    options.page !== undefined || options.limit !== undefined;

  if (!hasPagination) {
    return { complaints, total };
  }

  const limit = Math.min(Math.max(Number.parseInt(options.limit, 10) || 10, 1), 100);
  const page = Math.max(Number.parseInt(options.page, 10) || 1, 1);
  const totalPages = Math.max(Math.ceil(total / limit), 1);
  const offset = (page - 1) * limit;
  const paginated = complaints.slice(offset, offset + limit);

  return {
    complaints: paginated,
    total,
    page,
    limit,
    totalPages,
  };
}

/**
 * Fetches a single complaint by ID, enforcing citizen ownership or admin role.
 */
export async function getComplaintById(complaintId, user, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const doc = await db.collection(COMPLAINTS_COLLECTION).doc(complaintId).get();

  if (!doc.exists) {
    const err = new Error(`Complaint "${complaintId}" not found.`);
    err.statusCode = 404;
    throw err;
  }

  const data = doc.data();
  if (user.role !== 'admin' && data.userId !== user.uid) {
    const err = new Error('You do not have permission to access this complaint.');
    err.statusCode = 403;
    throw err;
  }

  return serializeComplaint(data, doc.id);
}

/**
 * Admin-only: lists all complaints with optional filters and pagination, newest first.
 */
export async function listAllComplaintsAdmin(filters = {}, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snapshot = await db
    .collection(COMPLAINTS_COLLECTION)
    .orderBy('createdAt', 'desc')
    .get();

  let complaints = snapshot.docs.map((doc) =>
    serializeComplaint(doc.data(), doc.id)
  );

  complaints.sort((a, b) =>
    (b.createdAt || '').localeCompare(a.createdAt || '')
  );

  if (filters.status) {
    complaints = complaints.filter((c) => c.status === filters.status);
  }
  if (filters.priority) {
    complaints = complaints.filter((c) => c.priority === filters.priority);
  }
  if (filters.category) {
    complaints = complaints.filter((c) => c.category === filters.category);
  }
  if (filters.department) {
    complaints = complaints.filter((c) => c.department === filters.department);
  }

  const total = complaints.length;
  const hasPagination =
    filters.page !== undefined || filters.limit !== undefined;

  if (!hasPagination) {
    return { complaints, total };
  }

  const limit = Math.min(Math.max(Number.parseInt(filters.limit, 10) || 10, 1), 100);
  const page = Math.max(Number.parseInt(filters.page, 10) || 1, 1);
  const totalPages = Math.max(Math.ceil(total / limit), 1);
  const offset = (page - 1) * limit;

  return {
    complaints: complaints.slice(offset, offset + limit),
    total,
    page,
    limit,
    totalPages,
  };
}

/**
 * Admin-only: updates status (and optionally priority, department, category, and note)
 * while preserving previousStatus in statusHistory and keeping aiAnalysis untouched.
 */
export async function updateComplaintStatus(
  complaintId,
  adminUser,
  { status, priority, department, category, note },
  dbOverride = null
) {
  if (!status || !VALID_STATUSES.includes(status)) {
    const err = new Error(
      `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}.`
    );
    err.statusCode = 400;
    throw err;
  }

  if (priority !== undefined && !VALID_PRIORITIES.includes(priority)) {
    const err = new Error(
      `Invalid priority. Must be one of: ${VALID_PRIORITIES.join(', ')}.`
    );
    err.statusCode = 400;
    throw err;
  }

  if (department !== undefined && !String(department).trim()) {
    const err = new Error('Department cannot be empty.');
    err.statusCode = 400;
    throw err;
  }

  if (category !== undefined && !String(category).trim()) {
    const err = new Error('Category cannot be empty.');
    err.statusCode = 400;
    throw err;
  }

  const db = dbOverride || getFirestoreDb();
  const docRef = db.collection(COMPLAINTS_COLLECTION).doc(complaintId);
  const doc = await docRef.get();

  if (!doc.exists) {
    const err = new Error(`Complaint "${complaintId}" not found.`);
    err.statusCode = 404;
    throw err;
  }

  const existing = doc.data();
  const nowIso = new Date().toISOString();
  const historyEntry = {
    previousStatus: existing.status,
    status,
    changedBy: adminUser.uid,
    role: 'admin',
    note: note ? String(note).trim() : `Status updated to ${status}.`,
    timestamp: nowIso,
  };

  const nextHistory = Array.isArray(existing.statusHistory)
    ? [...existing.statusHistory, historyEntry]
    : [historyEntry];

  const updates = {
    status,
    statusHistory: nextHistory,
    updatedAt: FieldValue.serverTimestamp(),
  };

  if (priority !== undefined) {
    updates.priority = priority;
  }
  if (department !== undefined) {
    updates.department = String(department).trim();
  }
  if (category !== undefined) {
    updates.category = String(category).trim();
  }

  await docRef.update(updates);

  return serializeComplaint(
    {
      ...existing,
      ...updates,
      updatedAt: nowIso,
    },
    doc.id
  );
}
