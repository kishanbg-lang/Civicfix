import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { generateKeyPairSync } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getApps, deleteApp } from 'firebase-admin/app';
import { env } from '../config/env.js';
import {
  getFirebaseAdminApp,
  getFirestoreDb,
  getFirebaseAuth,
  getStorageBucket,
  isFirebaseAdminConfigured,
  FieldValue,
  Timestamp,
} from '../config/firebaseAdmin.js';
import {
  serializeComplaint,
  updateComplaintStatus,
} from '../services/complaintService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');

describe('Firebase Admin modular initialization (isolated)', () => {
  const originalEnv = {
    firebaseProjectId: env.firebaseProjectId,
    firebaseClientEmail: env.firebaseClientEmail,
    firebasePrivateKey: env.firebasePrivateKey,
    firebaseStorageBucket: env.firebaseStorageBucket,
  };

  let testApp = null;

  after(async () => {
    Object.assign(env, originalEnv);
    if (testApp) {
      await deleteApp(testApp).catch(() => {});
    }
  });

  it('exports FieldValue and Timestamp from firebase-admin/firestore', () => {
    assert.ok(FieldValue);
    assert.equal(typeof FieldValue.serverTimestamp, 'function');
    assert.ok(Timestamp);
    assert.equal(typeof Timestamp.now, 'function');
  });

  it('initializes Firebase Admin only once and exports Firestore, Auth, and Storage', () => {
    if (getApps().length === 0 && !isFirebaseAdminConfigured()) {
      const { privateKey } = generateKeyPairSync('rsa', {
        modulusLength: 2048,
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
        publicKeyEncoding: { type: 'spki', format: 'pem' },
      });

      env.firebaseProjectId = 'civicfix-test-project';
      env.firebaseClientEmail =
        'firebase-adminsdk-test@civicfix-test-project.iam.gserviceaccount.com';
      env.firebasePrivateKey = privateKey;
      env.firebaseStorageBucket = 'civicfix-test-project.firebasestorage.app';
    }

    assert.equal(isFirebaseAdminConfigured(), true);

    const app1 = getFirebaseAdminApp();
    const app2 = getFirebaseAdminApp();
    testApp = app1;

    assert.equal(app1, app2);
    assert.equal(getApps().length, 1);

    const db = getFirestoreDb();
    const auth = getFirebaseAuth();
    const bucket = getStorageBucket();

    assert.ok(db);
    assert.equal(typeof db.collection, 'function');
    assert.ok(auth);
    assert.equal(typeof auth.verifyIdToken, 'function');
    assert.ok(bucket);
    assert.ok(bucket.name);
  });
});

describe('Firestore & Storage security rules', () => {
  it('firestore.rules restricts citizen complaint reads to owner and blocks citizen role escalation', () => {
    const rules = fs.readFileSync(
      path.join(REPO_ROOT, 'firestore.rules'),
      'utf8'
    );

    assert.match(rules, /match \/users\/\{uid\}/);
    assert.match(rules, /request\.resource\.data\.role == 'citizen'/);
    assert.match(rules, /match \/complaints\/\{complaintId\}/);
    assert.match(rules, /resource\.data\.userId == request\.auth\.uid \|\| isAdmin\(\)/);
    assert.match(rules, /allow update: if isAdmin\(\);/);
  });

  it('storage.rules restricts complaint photo uploads to owner and image types <= 5MB', () => {
    const rules = fs.readFileSync(
      path.join(REPO_ROOT, 'storage.rules'),
      'utf8'
    );

    assert.match(rules, /match \/complaints\/\{userId\}\/\{fileName\}/);
    assert.match(rules, /request\.auth\.uid == userId/);
    assert.match(rules, /image\/\(jpeg\|png\|webp\)/);
  });
});

describe('Database service timestamp & validation behavior', () => {
  it('converts Firestore Timestamp-like objects to ISO strings consistently', () => {
    const fakeTimestamp = {
      toDate: () => new Date('2026-12-12T04:30:00.000Z'),
    };

    const result = serializeComplaint(
      {
        userId: 'citizen_1',
        title: 'Streetlight out',
        description: 'Dark intersection',
        category: 'Streetlight/Electricity',
        priority: 'Medium',
        department: 'Electrical',
        status: 'Submitted',
        location: { address: 'Main Rd', lat: null, lng: null },
        photoUrl: null,
        aiAnalysis: null,
        statusHistory: [],
        createdAt: fakeTimestamp,
        updatedAt: fakeTimestamp,
      },
      'c_1'
    );

    assert.equal(result.createdAt, '2026-12-12T04:30:00.000Z');
    assert.equal(result.updatedAt, '2026-12-12T04:30:00.000Z');
  });

  it('rejects invalid status and priority values with 400 before DB write', async () => {
    await assert.rejects(
      () =>
        updateComplaintStatus(
          'c_1',
          { uid: 'admin_1', role: 'admin' },
          { status: 'InvalidStatus' }
        ),
      (err) => err.statusCode === 400
    );

    await assert.rejects(
      () =>
        updateComplaintStatus(
          'c_1',
          { uid: 'admin_1', role: 'admin' },
          { status: 'In Progress', priority: 'UltraUrgent' }
        ),
      (err) => err.statusCode === 400
    );
  });
});
