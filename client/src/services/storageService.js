import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  storage,
  isFirebaseConfigured,
  isStorageConfigured,
} from '../firebase/firebase.js';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FALLBACK_DIMENSION = 1024;
const MAX_DATA_URL_LENGTH = 650 * 1024;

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

async function compressImageToDataUrl(file) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to read selected image file.'));
      el.src = objectUrl;
    });

    const scale = Math.min(
      1,
      MAX_FALLBACK_DIMENSION / Math.max(img.width || 1, img.height || 1)
    );
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image processing is not supported in this browser.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/jpeg', 0.78);
    if (dataUrl.length > MAX_DATA_URL_LENGTH) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.55);
    }
    if (dataUrl.length > MAX_DATA_URL_LENGTH) {
      throw new Error('Compressed image is still too large. Please choose a smaller photo.');
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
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
    return compressImageToDataUrl(file);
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
      return compressImageToDataUrl(file);
    }
    throw err;
  }
}
