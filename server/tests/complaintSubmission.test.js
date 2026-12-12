import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createVerifyAuthToken } from '../middleware/authMiddleware.js';
import { createComplaint } from '../services/complaintService.js';
import { notFoundHandler, errorHandler } from '../middleware/errorHandler.js';

function createMockFirestore() {
  const collections = new Map();
  let autoId = 1;

  function getCol(name) {
    if (!collections.has(name)) collections.set(name, new Map());
    return collections.get(name);
  }

  return {
    collections,
    collection(name) {
      const col = getCol(name);
      return {
        doc(id = `complaint_${autoId++}`) {
          return {
            id,
            async get() {
              const data = col.get(id);
              return {
                id,
                exists: Boolean(data),
                data: () => (data ? { ...data } : undefined),
              };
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

function buildApp(db, analyzerFn) {
  const verifyAuth = createVerifyAuthToken({
    getAuth: () => ({
      async verifyIdToken(token) {
        if (token === 'valid-citizen-token') {
          return {
            uid: 'citizen_uid_123',
            email: 'citizen@example.com',
            name: 'Citizen User',
          };
        }
        throw new Error('Invalid token');
      },
    }),
    getDb: () => db,
    serverTimestamp: () => '2026-12-12T05:10:00.000Z',
  });

  const app = express();
  app.use(express.json());

  app.post('/api/complaints', verifyAuth, async (req, res, next) => {
    try {
      const { title, description, category, location, photoUrl } = req.body || {};
      const complaint = await createComplaint({
        user: req.user,
        title,
        description,
        category,
        location,
        photoUrl,
        db,
        analyzer: analyzerFn,
        geminiConfigured: () => true,
      });

      res.status(201).json({
        success: true,
        message: 'Complaint submitted successfully.',
        complaint,
      });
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

describe('Complaint Submission Workflow (POST /api/complaints)', () => {
  it('1-5 & 8. Submits valid complaint, invokes Gemini, stores aiAnalysis in Firestore under verified UID, and ignores spoofed userId', async () => {
    const db = createMockFirestore();
    let analyzerCalledWith = null;

    const mockAnalyzer = async (input) => {
      analyzerCalledWith = input;
      return {
        category: 'Road/Pothole',
        priority: 'High',
        department: 'Public Works',
        summary: 'Large pothole near school entrance.',
        reason: 'Safety hazard for students and vehicles.',
        keywords: ['pothole', 'school', 'road'],
        suggestedAction: 'Dispatch road repair crew.',
        similarComplaints: [],
      };
    };

    const app = buildApp(db, mockAnalyzer);

    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/complaints`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer valid-citizen-token',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: 'spoofed_other_user',
          title: 'Large pothole near school',
          description: 'Causing hazards for vehicles and students.',
          location: 'Main Road, Mysuru',
          photoUrl:
            'https://firebasestorage.googleapis.com/v0/b/civicfix.appspot.com/o/complaints%2Fcitizen_uid_123%2Fpothole.jpg?alt=media',
        }),
      });

      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.success, true);

      // Confirm Gemini was called
      assert.ok(analyzerCalledWith);
      assert.equal(analyzerCalledWith.title, 'Large pothole near school');

      // Confirm complaint and aiAnalysis saved in Firestore under verified UID
      const savedComplaints = db.collections.get('complaints');
      assert.equal(savedComplaints.size, 1);
      const stored = Array.from(savedComplaints.values())[0];

      assert.equal(stored.userId, 'citizen_uid_123');
      assert.notEqual(stored.userId, 'spoofed_other_user');
      assert.equal(stored.status, 'Submitted');
      assert.equal(stored.category, 'Road/Pothole');
      assert.equal(stored.priority, 'High');
      assert.equal(stored.department, 'Public Works');
      assert.equal(stored.aiAnalysis.summary, 'Large pothole near school entrance.');
      assert.equal(
        stored.photoUrl,
        'https://firebasestorage.googleapis.com/v0/b/civicfix.appspot.com/o/complaints%2Fcitizen_uid_123%2Fpothole.jpg?alt=media'
      );
      assert.equal(stored.statusHistory.length, 1);
    });
  });

  it('6. Rejects invalid input (missing title or description) with 400', async () => {
    const db = createMockFirestore();
    const app = buildApp(db, async () => {
      throw new Error('Should not call Gemini on invalid input');
    });

    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/complaints`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer valid-citizen-token',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: 'Only title' }),
      });

      assert.equal(res.status, 400);
      const body = await res.json();
      assert.match(body.error, /description is required/i);
    });
  });

  it('7. Simulates Gemini failure and confirms aiAnalysis is null (no fake AI response)', async () => {
    const db = createMockFirestore();
    const failingAnalyzer = async () => {
      const err = new Error('Gemini upstream outage');
      err.statusCode = 502;
      throw err;
    };

    const app = buildApp(db, failingAnalyzer);

    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/complaints`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer valid-citizen-token',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: 'Water leak on 2nd Cross',
          description: 'Clean water leaking from main valve.',
          location: '2nd Cross, Mysuru',
        }),
      });

      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.success, true);
      assert.equal(body.complaint.status, 'Submitted');
      assert.equal(body.complaint.aiAnalysis, null);
      assert.equal(body.complaint.priority, 'Medium');
      assert.equal(body.complaint.department, 'General Administration');
    });
  });
});
