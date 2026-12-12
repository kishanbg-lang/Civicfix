import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import {
  auth,
  db,
  isFirebaseConfigured,
} from '../firebase/firebaseConfig.js';

function assertFirebaseReady() {
  if (!isFirebaseConfigured || !auth) {
    throw new Error(
      'Firebase is not configured. Add VITE_FIREBASE_* keys to client/.env.'
    );
  }
}

export async function signInWithEmail(email, password) {
  assertFirebaseReady();
  const credential = await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );
  return credential.user;
}

export async function registerWithEmail({ name, email, password }) {
  assertFirebaseReady();
  const cleanName = name.trim();
  const credential = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );

  if (cleanName) {
    await updateProfile(credential.user, { displayName: cleanName });
    await credential.user.getIdToken(true);
  }

  if (db) {
    try {
      await setDoc(
        doc(db, 'users', credential.user.uid),
        {
          uid: credential.user.uid,
          name: cleanName || email.split('@')[0],
          email: credential.user.email || email.trim(),
          role: 'citizen',
          createdAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      // Backend authMiddleware also creates users/{uid} on first API request if client write is restricted.
      console.warn('Firestore user profile sync deferred to backend:', err.message);
    }
  }

  return credential.user;
}

export async function fetchUserProfile(firebaseUser) {
  if (!firebaseUser) return null;

  let claimRole = 'citizen';
  try {
    const tokenResult = await firebaseUser.getIdTokenResult();
    if (
      tokenResult.claims?.role === 'admin' ||
      tokenResult.claims?.admin === true
    ) {
      claimRole = 'admin';
    }
  } catch {
    // Ignore token claim read failure
  }

  let firestoreData = null;
  if (db) {
    try {
      const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
      if (snap.exists()) {
        firestoreData = snap.data();
      }
    } catch (err) {
      console.warn('Unable to read users/{uid} from Firestore:', err.message);
    }
  }

  const resolvedRole =
    claimRole === 'admin' || firestoreData?.role === 'admin'
      ? 'admin'
      : 'citizen';

  return {
    uid: firebaseUser.uid,
    name:
      firestoreData?.name ||
      firebaseUser.displayName ||
      firebaseUser.email?.split('@')[0] ||
      'Citizen',
    email: firestoreData?.email || firebaseUser.email || '',
    role: resolvedRole,
  };
}

export async function updateUserProfileInfo({ name }) {
  assertFirebaseReady();
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('No authenticated user found.');
  }
  const cleanName = String(name || '').trim();
  if (!cleanName) {
    throw new Error('Display name cannot be empty.');
  }

  await updateProfile(currentUser, { displayName: cleanName });

  if (db) {
    await setDoc(
      doc(db, 'users', currentUser.uid),
      {
        uid: currentUser.uid,
        name: cleanName,
        email: currentUser.email || '',
      },
      { merge: true }
    );
  }

  return fetchUserProfile(currentUser);
}

export async function changeUserPassword(currentPassword, newPassword) {
  assertFirebaseReady();
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.email) {
    throw new Error('No authenticated email/password user found.');
  }
  const credential = EmailAuthProvider.credential(
    currentUser.email,
    currentPassword
  );
  await reauthenticateWithCredential(currentUser, credential);
  await updatePassword(currentUser, newPassword);
}

export async function signOutUser() {
  if (!auth) return;
  await signOut(auth);
}
