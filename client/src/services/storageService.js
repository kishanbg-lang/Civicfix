import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage, isFirebaseConfigured } from '../firebase/firebaseConfig.js';

export const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export async function uploadComplaintPhoto(file, userId) {
  if (!file) return null;

  if (!isFirebaseConfigured || !storage) {
    throw new Error(
      'Firebase Storage is not configured. Add VITE_FIREBASE_* variables to client/.env.'
    );
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Only JPEG, PNG, and WebP images are allowed.');
  }

  if (file.size > MAX_PHOTO_SIZE_BYTES) {
    throw new Error('Photo must be 5 MB or smaller.');
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageRef = ref(
    storage,
    `complaints/${userId}/${Date.now()}_${safeName}`
  );

  const snapshot = await uploadBytes(storageRef, file);
  return getDownloadURL(snapshot.ref);
}
