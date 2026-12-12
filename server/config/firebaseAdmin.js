import fs from 'node:fs';
import path from 'node:path';
import admin from 'firebase-admin';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { env } from './env.js';

let firebaseApp = null;

/**
 * Resolves Firebase Admin credentials from either a service account JSON file
 * or individual environment variables. Returns null if not yet configured.
 */
function resolveCredential() {
  if (env.firebaseServiceAccountPath) {
    const resolvedPath = path.resolve(process.cwd(), env.firebaseServiceAccountPath);
    if (fs.existsSync(resolvedPath)) {
      const serviceAccount = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
      return admin.credential.cert(serviceAccount);
    }
  }

  if (env.firebaseProjectId && env.firebaseClientEmail && env.firebasePrivateKey) {
    return admin.credential.cert({
      projectId: env.firebaseProjectId,
      clientEmail: env.firebaseClientEmail,
      privateKey: env.firebasePrivateKey,
    });
  }

  return null;
}

export function isFirebaseAdminConfigured() {
  return admin.apps.length > 0 || resolveCredential() !== null;
}

/**
 * Initializes and returns the singleton Firebase Admin app.
 * Uses a single Firestore database instance across the backend.
 */
export function getFirebaseAdminApp() {
  if (firebaseApp) {
    return firebaseApp;
  }

  if (admin.apps.length > 0) {
    firebaseApp = admin.apps[0];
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

  firebaseApp = admin.initializeApp({
    credential,
    storageBucket: env.firebaseStorageBucket || undefined,
  });

  return firebaseApp;
}

export function getFirestoreDb() {
  return getFirebaseAdminApp().firestore();
}

export function getFirebaseAuth() {
  return getFirebaseAdminApp().auth();
}

export function getStorageBucket() {
  return getFirebaseAdminApp().storage().bucket();
}

export { admin, FieldValue, Timestamp };
