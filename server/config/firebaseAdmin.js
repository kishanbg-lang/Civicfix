import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { env } from './env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(__dirname, '..');

let firebaseApp = null;

/**
 * Resolves Firebase Admin credentials from either a service account JSON file
 * or individual environment variables. Returns null if not yet configured.
 */
function resolveCredential() {
  if (env.firebaseServiceAccountPath) {
    const candidates = [
      path.resolve(process.cwd(), env.firebaseServiceAccountPath),
      path.resolve(SERVER_ROOT, env.firebaseServiceAccountPath),
    ];
    const resolvedPath = candidates.find((p) => fs.existsSync(p));
    if (resolvedPath) {
      const serviceAccount = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
      return cert(serviceAccount);
    }
  }

  if (env.firebaseProjectId && env.firebaseClientEmail && env.firebasePrivateKey) {
    return cert({
      projectId: env.firebaseProjectId,
      clientEmail: env.firebaseClientEmail,
      privateKey: env.firebasePrivateKey,
    });
  }

  return null;
}

export function isFirebaseAdminConfigured() {
  return getApps().length > 0 || resolveCredential() !== null;
}

/**
 * Initializes and returns the singleton Firebase Admin app.
 * Uses a single Firestore database instance across the backend.
 */
export function getFirebaseAdminApp() {
  if (firebaseApp) {
    return firebaseApp;
  }

  const existingApps = getApps();
  if (existingApps.length > 0) {
    firebaseApp = existingApps[0];
    return firebaseApp;
  }

  const credential = resolveCredential();
  if (!credential) {
    const error = new Error(
      'Firebase Admin credentials are not configured. Set FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_PROJECT_ID/CLIENT_EMAIL/PRIVATE_KEY in server/.env.'
    );
    error.statusCode = 503;
    throw error;
  }

  firebaseApp = initializeApp({
    credential,
    storageBucket: env.firebaseStorageBucket || undefined,
  });

  return firebaseApp;
}

export function getFirestoreDb() {
  return getFirestore(getFirebaseAdminApp());
}

export function getFirebaseAuth() {
  return getAuth(getFirebaseAdminApp());
}

export function getStorageBucket() {
  return getStorage(getFirebaseAdminApp()).bucket();
}

export { FieldValue, Timestamp };
