import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from '../firebase/firebase.js';

export async function uploadComplaintPhoto(file, userId) {
  if (!file) return null;
  if (!storage) {
    throw new Error(
      'Firebase Storage is not configured. Remove the photo or configure VITE_FIREBASE_STORAGE_BUCKET.'
    );
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `complaints/${userId || 'anonymous'}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  await uploadBytes(storageRef, file);
  const downloadUrl = await getDownloadURL(storageRef);
  return downloadUrl;
}
