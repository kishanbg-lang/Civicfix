import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createVerifyAuthToken } from '../middleware/authMiddleware.js';
import {
  createComplaint,
  validatePhotoUrl,
} from '../services/complaintService.js';
import { notFoundHandler, errorHandler } from '../middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');

function createMockDb() {
  const collections = new Map();
  let autoId = 1;
  return {
    collections,
    collection(name) {
      if (!collections.has(name)) collections.set(name, new Map());
      const col = collections.get(name);
      return {
        doc(id = `c_${autoId++}`) {
          return {
            id,
            async get() {
              const data = col.get(id);
              return { id, exists: Boolean(data), data: () => (data ? { ...data } : undefined) };
            },
            async set(data) {
              col.set(id, { ...data });
            },
          };
        },
      };
    },
  };
}

function buildPhotoTestApp(db) {
  const verifyAuth = createVerifyAuthToken({
    getAuth: () => ({
      async verifyIdToken(token) {
        if (token === 'token-citizen-1') {
          return { uid: 'citizen_1', email: 'c1@example.com', name: 'Citizen 1' };
        }
        throw new Error('Invalid token');
      },
    }),
    getDb: () => db,
    serverTimestamp: () => '2026-12-12T05:30:00.000Z',
  });

  const app = express();
  app.use(express.json());
  app.post('/api/complaints', verifyAuth, async (req, res, next) => {
    try {
      const complaint = await createComplaint({
        user: req.user,
        ...req.body,
        db,
        geminiConfigured: () => false,
      });
      res.status(201).json({ success: true, complaint });
    } catch (err) {
      next(err);
    }
  });
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

async function withServer(app, fn) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

describe('Complaint Photo Upload & Validation', () => {
  it('1 & 5. Accepts valid Firebase Storage image URL (JPEG/PNG/WebP) and saves reference to complaint', async () => {
    const db = createMockDb();
    const app = buildPhotoTestApp(db);
    const validUrl =
      'https://firebasestorage.googleapis.com/v0/b/civicfix.firebasestorage.app/o/complaints%2Fcitizen_1%2F170000_road.webp?alt=media';

    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/complaints`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-citizen-1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: 'Broken road',
          description: 'Surface cracked',
          photoUrl: validUrl,
        }),
      });
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.complaint.photoUrl, validUrl);
    });
  });

  it('2. Rejects unsupported file types (.exe, .svg, .js) and untrusted non-Firebase URLs with 400', () => {
    assert.throws(
      () =>
        validatePhotoUrl(
          'https://firebasestorage.googleapis.com/v0/b/civicfix/o/complaints%2Fcitizen_1%2Fpayload.exe?alt=media',
          'citizen_1'
        ),
      (err) => err.statusCode === 400
    );

    assert.throws(
      () =>
        validatePhotoUrl(
          'https://firebasestorage.googleapis.com/v0/b/civicfix/o/complaints%2Fcitizen_1%2Fscript.svg?alt=media',
          'citizen_1'
        ),
      (err) => err.statusCode === 400
    );

    assert.throws(
      () => validatePhotoUrl('https://evil.example.com/photo.jpg', 'citizen_1'),
      (err) => err.statusCode === 400
    );

    const validDataUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
    assert.equal(validatePhotoUrl(validDataUrl, 'citizen_1'), validDataUrl);

    assert.throws(
      () => validatePhotoUrl('data:image/svg+xml;base64,PHN2Zz4=', 'citizen_1'),
      (err) => err.statusCode === 400
    );
  });

  it('3. Enforces 5 MB upload size limit and safe MIME types in storage.rules & client storageService', () => {
    const rules = fs.readFileSync(path.join(REPO_ROOT, 'storage.rules'), 'utf8');
    assert.match(rules, /request\.resource\.size <= 5 \* 1024 \* 1024/);
    assert.match(rules, /image\/\(jpeg\|png\|webp\)/);

    const clientStorage = fs.readFileSync(
      path.join(REPO_ROOT, 'client/src/services/storageService.js'),
      'utf8'
    );
    assert.match(clientStorage, /5 \* 1024 \* 1024/);
    assert.match(clientStorage, /'image\/jpeg', 'image\/png', 'image\/webp'/);
  });

  it('4. Rejects attaching a photo owned by another citizen with 403', async () => {
    const db = createMockDb();
    const app = buildPhotoTestApp(db);
    const otherUserPhoto =
      'https://firebasestorage.googleapis.com/v0/b/civicfix/o/complaints%2Fother_citizen%2Fphoto.png?alt=media';

    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/complaints`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-citizen-1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: 'Broken curb',
          description: 'Using another user photo',
          photoUrl: otherUserPhoto,
        }),
      });
      assert.equal(res.status, 403);
    });
  });

  it('6. Blocks unauthenticated complaint submission (401) and private photo reads in storage.rules', async () => {
    const db = createMockDb();
    const app = buildPhotoTestApp(db);

    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/complaints`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Test', description: 'Test' }),
      });
      assert.equal(res.status, 401);
    });

    const rules = fs.readFileSync(path.join(REPO_ROOT, 'storage.rules'), 'utf8');
    assert.match(rules, /allow read: if isSignedIn\(\) && \(request\.auth\.uid == userId \|\| isAdmin\(\)\)/);
  });
});
