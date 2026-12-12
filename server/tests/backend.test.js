import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../server.js';
import { env } from '../config/env.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import {
  normalizeLocation,
  serializeComplaint,
  computePendingAlert,
  VALID_STATUSES,
  VALID_PRIORITIES,
} from '../services/complaintService.js';
import {
  analyzeComplaint,
  ALLOWED_CATEGORIES,
  ALLOWED_PRIORITIES,
  ALLOWED_DEPARTMENTS,
} from '../services/geminiService.js';

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

describe('Health endpoint', () => {
  it('GET / returns 200 with API status and health path', async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.message, 'CivicFix API is running');
    assert.equal(body.health, '/api/health');
  });

  it('GET /api/health returns 200 ok', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'civicfix-api');
  });

  it('Unknown route returns 404 JSON', async () => {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.match(body.error, /Route not found/);
  });
});

describe('Authentication enforcement on protected endpoints', () => {
  const protectedRoutes = [
    ['GET', '/api/auth/me'],
    ['POST', '/api/complaints'],
    ['GET', '/api/complaints/my'],
    ['GET', '/api/complaints/sample-id'],
    ['GET', '/api/admin/complaints'],
    ['PATCH', '/api/complaints/sample-id/status'],
    ['POST', '/api/ai/analyze-complaint'],
  ];

  for (const [method, path] of protectedRoutes) {
    it(`${method} ${path} rejects missing Authorization header with 401`, async () => {
      const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: method === 'GET' ? undefined : JSON.stringify({}),
      });
      assert.equal(res.status, 401);
      const body = await res.json();
      assert.ok(body.error);
    });
  }
});

describe('Admin authorization middleware', () => {
  it('rejects citizen role with 403', () => {
    const req = { user: { uid: 'u1', role: 'citizen' } };
    let statusCode = null;
    let jsonBody = null;
    let nextCalled = false;
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(body) {
        jsonBody = body;
        return this;
      },
    };

    requireAdmin(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(statusCode, 403);
    assert.match(jsonBody.error, /Admin authorization/);
  });

  it('allows admin role', () => {
    const req = { user: { uid: 'a1', role: 'admin' } };
    let nextCalled = false;
    const res = {
      status() {
        throw new Error('Should not send error status');
      },
    };

    requireAdmin(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
  });
});

describe('Complaint data normalization and schema helpers', () => {
  it('normalizes string and object locations', () => {
    assert.deepEqual(normalizeLocation('100 Main St'), {
      address: '100 Main St',
      lat: null,
      lng: null,
    });

    assert.deepEqual(
      normalizeLocation({ address: 'Elm St', lat: '37.7', lng: '-122.4' }),
      { address: 'Elm St', lat: 37.7, lng: -122.4 }
    );
  });

  it('serializes complaint matching Firestore schema', () => {
    const serialized = serializeComplaint(
      {
        userId: 'uid_1',
        title: 'Broken pipe',
        description: 'Water leaking on sidewalk',
        category: 'Water Leakage',
        priority: 'High',
        department: 'Water Supply',
        status: 'Submitted',
        location: { address: '5th Ave', lat: null, lng: null },
        photoUrl: 'https://example.com/photo.jpg',
        aiAnalysis: {
          category: 'Water Leakage',
          priority: 'High',
          department: 'Water Supply',
          summary: 'Active water leak on 5th Ave.',
          reason: 'Water waste and slip hazard.',
          keywords: ['water', 'leak', 'sidewalk'],
          suggestedAction: 'Dispatch water utility crew.',
          similarComplaints: [],
        },
        statusHistory: [
          {
            status: 'Submitted',
            changedBy: 'uid_1',
            role: 'citizen',
            note: 'Submitted',
            timestamp: '2026-12-12T04:00:00.000Z',
          },
        ],
        createdAt: '2026-12-12T04:00:00.000Z',
        updatedAt: '2026-12-12T04:00:00.000Z',
      },
      'doc_123'
    );

    assert.equal(serialized.complaintId, 'doc_123');
    assert.equal(serialized.userId, 'uid_1');
    assert.equal(serialized.photoUrl, 'https://example.com/photo.jpg');
    assert.equal(serialized.aiAnalysis.department, 'Water Supply');
    assert.equal(serialized.statusHistory.length, 1);
  });

  it('defines expected status and priority enums', () => {
    assert.deepEqual(VALID_STATUSES, [
      'Submitted',
      'Under Review',
      'In Review',
      'Assigned',
      'In Progress',
      'Resolved',
      'Rejected',
    ]);
    assert.deepEqual(VALID_PRIORITIES, ['Low', 'Medium', 'High', 'Critical']);
  });

  it('flags unresolved complaints without progress for 7+ days and notifies citizen and admin', () => {
    const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString();
    const overdue = computePendingAlert({
      status: 'Submitted',
      createdAt: eightDaysAgo,
      updatedAt: eightDaysAgo,
    });
    assert.equal(overdue.isOverdue, true);
    assert.ok(overdue.daysPending >= 8);
    assert.match(overdue.adminMessage, /has not progressed/);
    assert.match(overdue.citizenMessage, /administrator has been notified/);

    const resolvedOld = computePendingAlert({
      status: 'Resolved',
      createdAt: eightDaysAgo,
      updatedAt: eightDaysAgo,
    });
    assert.equal(resolvedOld.isOverdue, false);
  });
});

describe('Gemini AI service configuration guard', () => {
  it('exposes allowed category, priority, and department enums', () => {
    assert.ok(ALLOWED_CATEGORIES.includes('Road/Pothole'));
    assert.ok(ALLOWED_PRIORITIES.includes('High'));
    assert.ok(ALLOWED_DEPARTMENTS.includes('Public Works'));
  });

  it('validates missing title or description with 400 (positional args)', async () => {
    await assert.rejects(
      () => analyzeComplaint('', 'Missing title', 'Main St'),
      (err) => err.statusCode === 400
    );
  });

  it('throws 503 when GEMINI_API_KEY is not configured (no fake AI)', async () => {
    const originalKey = env.geminiApiKey;
    env.geminiApiKey = '';
    try {
      await assert.rejects(
        () =>
          analyzeComplaint({
            title: 'Pothole',
            description: 'Large pothole on Oak St',
          }),
        (err) => err.statusCode === 503 && /GEMINI_API_KEY/.test(err.message)
      );
    } finally {
      env.geminiApiKey = originalKey;
    }
  });
});
