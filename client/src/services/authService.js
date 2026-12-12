import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../firebase/firebase.js';

function assertConfigured() {
  if (!isFirebaseConfigured || !auth) {
    throw new Error(
      'Firebase is not configured. Add VITE_FIREBASE_* environment variables in client/.env.'
    );
  }
}

export function mapFirebaseAuthError(err) {
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/user-not-found':
      return 'No citizen account found with that email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Firebase Authentication.';
    default:
      return err?.message || 'Authentication failed. Please try again.';
  }
}

export async function signInWithEmail(email, password) {
  assertConfigured();
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return credential.user;
}

export async function registerCitizen(name, email, password) {
  assertConfigured();
  const trimmedName = name.trim();
  const trimmedEmail = email.trim();

  const credential = await createUserWithEmailAndPassword(
    auth,
    trimmedEmail,
    password
  );
  const createdUser = credential.user;

  if (trimmedName) {
    await updateProfile(createdUser, { displayName: trimmedName });
  }

  if (db) {
    const profileDoc = {
      uid: createdUser.uid,
      name: trimmedName || trimmedEmail.split('@')[0],
      email: createdUser.email || trimmedEmail,
      role: 'citizen',
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', createdUser.uid), profileDoc, { merge: true });
  }

  return createdUser;
}

export async function fetchUserProfile(uid) {
  if (!db || !uid) return null;
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? snap.data() : null;
}

export async function updateCitizenProfile(uid, { name }) {
  assertConfigured();
  const trimmedName = String(name || '').trim();
  if (!trimmedName) {
    throw new Error('Display name cannot be empty.');
  }

  if (auth.currentUser) {
    await updateProfile(auth.currentUser, { displayName: trimmedName });
  }

  if (db && uid) {
    await updateDoc(doc(db, 'users', uid), { name: trimmedName });
  }

  return trimmedName;
}

export async function signOutUser() {
  if (!auth) return;
  await signOut(auth);
}

export async function updateUserProfileInfo({ name }) {
  assertConfigured();
  if (!auth.currentUser) throw new Error('No authenticated user.');
  return updateCitizenProfile(auth.currentUser.uid, { name });
}

export async function changeUserPassword(newPassword) {
  assertConfigured();
  if (!auth.currentUser) throw new Error('No authenticated user.');
  await updatePassword(auth.currentUser, newPassword);
}
