import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  storage,
  isFirebaseConfigured,
  isStorageConfigured,
} from '../firebase/firebase.js';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const STORAGE_UNAVAILABLE_MESSAGE =
  'Photo upload is currently unavailable. You can submit your complaint without a photo.';

const STORAGE_UNAVAILABLE_CODES = new Set([
  'storage/bucket-not-found',
  'storage/project-not-found',
  'storage/unauthorized',
  'storage/unauthenticated',
  'storage/retry-limit-exceeded',
  'storage/unknown',
]);

function createStorageUnavailableError() {
  const err = new Error(STORAGE_UNAVAILABLE_MESSAGE);
  err.isStorageUnavailable = true;
  return err;
}

export async function uploadComplaintPhoto(file, userId) {
  if (!file) return null;

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Only JPEG, PNG, and WebP images are allowed.');
  }

  if (file.size > MAX_PHOTO_BYTES) {
    throw new Error('Image size must be 5 MB or smaller.');
  }

  if (!isFirebaseConfigured || !isStorageConfigured || !storage) {
    throw createStorageUnavailableError();
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `complaints/${userId || 'anonymous'}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  try {
    await uploadBytes(storageRef, file, {
      contentType: file.type,
    });
    const downloadUrl = await getDownloadURL(storageRef);
    return downloadUrl;
  } catch (err) {
    if (
      STORAGE_UNAVAILABLE_CODES.has(err?.code) ||
      /storage|bucket|network|cors|billing|404|403/i.test(err?.message || '')
    ) {
      throw createStorageUnavailableError();
    }
    throw err;
  }
}
