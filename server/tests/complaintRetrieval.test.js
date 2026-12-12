import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createVerifyAuthToken } from '../middleware/authMiddleware.js';
import {
  getMyComplaints,
  getComplaintById,
} from '../services/complaintService.js';
import { notFoundHandler, errorHandler } from '../middleware/errorHandler.js';

function createSeededDb() {
  const users = new Map([
    ['citizen_a', { uid: 'citizen_a', name: 'Alice', email: 'a@example.com', role: 'citizen' }],
    ['citizen_b', { uid: 'citizen_b', name: 'Bob', email: 'b@example.com', role: 'citizen' }],
    ['citizen_empty', { uid: 'citizen_empty', name: 'Empty', email: 'e@example.com', role: 'citizen' }],
    ['admin_1', { uid: 'admin_1', name: 'Admin', email: 'admin@city.gov', role: 'admin' }],
  ]);

  const complaints = new Map([
    [
      'c_1',
      {
        complaintId: 'c_1',
        userId: 'citizen_a',
        title: 'Oldest pothole',
        description: 'First report',
        category: 'Road/Pothole',
        priority: 'Medium',
        department: 'Public Works',
        status: 'Submitted',
        location: { address: '1st St', lat: null, lng: null },
        photoUrl: null,
        aiAnalysis: null,
        statusHistory: [{ status: 'Submitted', changedBy: 'citizen_a', role: 'citizen', note: 'Created', timestamp: '2026-12-12T01:00:00.000Z' }],
        createdAt: '2026-12-12T01:00:00.000Z',
        updatedAt: '2026-12-12T01:00:00.000Z',
      },
    ],
    [
      'c_2',
      {
        complaintId: 'c_2',
        userId: 'citizen_a',
        title: 'Middle water leak',
        description: 'Second report',
        category: 'Water Supply',
        priority: 'High',
        department: 'Water Supply',
        status: 'In Review',
        location: { address: '2nd St', lat: null, lng: null },
        photoUrl: null,
        aiAnalysis: null,
        statusHistory: [],
        createdAt: '2026-12-12T02:00:00.000Z',
        updatedAt: '2026-12-12T02:00:00.000Z',
      },
    ],
    [
      'c_3',
      {
        complaintId: 'c_3',
        userId: 'citizen_a',
        title: 'Newest streetlight',
        description: 'Third report',
        category: 'Streetlight/Electricity',
        priority: 'High',
        department: 'Electrical',
        status: 'In Progress',
        location: { address: '3rd St', lat: null, lng: null },
        photoUrl: null,
        aiAnalysis: null,
        statusHistory: [],
        createdAt: '2026-12-12T03:00:00.000Z',
        updatedAt: '2026-12-12T03:00:00.000Z',
      },
    ],
    [
      'c_other',
      {
        complaintId: 'c_other',
        userId: 'citizen_b',
        title: 'Bob garbage issue',
        description: 'Belongs to citizen_b',
        category: 'Garbage/Sanitation',
        priority: 'Low',
        department: 'Sanitation',
        status: 'Submitted',
        location: { address: '4th St', lat: null, lng: null },
        photoUrl: null,
        aiAnalysis: null,
        statusHistory: [],
        createdAt: '2026-12-12T04:00:00.000Z',
        updatedAt: '2026-12-12T04:00:00.000Z',
      },
    ],
  ]);

  const mapByName = { users, complaints };

  return {
    collection(name) {
      const col = mapByName[name];
      return {
        doc(id) {
          return {
            id,
            async get() {
              const data = col.get(id);
              return { id, exists: Boolean(data), data: () => (data ? { ...data } : undefined) };
            },
          };
        },
        where(field, op, value) {
          return {
            async get() {
              const docs = [];
              for (const [id, data] of col.entries()) {
                if (op === '==' && data[field] === value) {
                  docs.push({ id, exists: true, data: () => ({ ...data }) });
                }
              }
              return { docs };
            },
          };
        },
      };
    },
  };
}

function buildRetrievalApp() {
  const db = createSeededDb();
  const tokens = {
    'token-a': { uid: 'citizen_a', email: 'a@example.com', name: 'Alice' },
    'token-empty': { uid: 'citizen_empty', email: 'e@example.com', name: 'Empty' },
    'token-admin': { uid: 'admin_1', email: 'admin@city.gov', name: 'Admin' },
  };

  const verifyAuth = createVerifyAuthToken({
    getAuth: () => ({
      async verifyIdToken(token) {
        if (!tokens[token]) throw new Error('Invalid token');
        return tokens[token];
      },
    }),
    getDb: () => db,
    serverTimestamp: () => '2026-12-12T05:00:00.000Z',
  });

  const app = express();
  app.use(express.json());

  app.get('/api/complaints/my', verifyAuth, async (req, res, next) => {
    try {
      const { page, limit } = req.query;
      const result = await getMyComplaints(req.user.uid, { page, limit }, db);
      res.status(200).json({
        complaints: result.complaints,
        count: result.complaints.length,
        total: result.total,
        ...(result.page !== undefined
          ? {
              page: result.page,
              limit: result.limit,
              totalPages: result.totalPages,
            }
          : {}),
      });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/complaints/:id', verifyAuth, async (req, res, next) => {
    try {
      const complaint = await getComplaintById(req.params.id, req.user, db);
      res.status(200).json({ complaint });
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

describe('Citizen Complaint Retrieval APIs', () => {
  const app = buildRetrievalApp();

  it('1. Citizen retrieves their own complaints sorted newest first', async () => {
    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/complaints/my`, {
        headers: { Authorization: 'Bearer token-a' },
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.count, 3);
      assert.equal(body.total, 3);
      assert.deepEqual(
        body.complaints.map((c) => c.complaintId),
        ['c_3', 'c_2', 'c_1']
      );
    });
  });

  it('2. Citizen receives an empty list when they have no complaints', async () => {
    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/complaints/my`, {
        headers: { Authorization: 'Bearer token-empty' },
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.deepEqual(body.complaints, []);
      assert.equal(body.count, 0);
      assert.equal(body.total, 0);
    });
  });

  it("3. Citizen cannot retrieve another user's complaint (403)", async () => {
    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/complaints/c_other`, {
        headers: { Authorization: 'Bearer token-a' },
      });
      assert.equal(res.status, 403);
    });
  });

  it('4. Admin can retrieve any complaint details including statusHistory', async () => {
    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/complaints/c_1`, {
        headers: { Authorization: 'Bearer token-admin' },
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.complaint.complaintId, 'c_1');
      assert.equal(body.complaint.statusHistory.length, 1);
    });
  });

  it('5. Missing complaint returns 404', async () => {
    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/complaints/does_not_exist`, {
        headers: { Authorization: 'Bearer token-a' },
      });
      assert.equal(res.status, 404);
    });
  });

  it('6. Missing token returns 401', async () => {
    await withServer(app, async (baseUrl) => {
      const res1 = await fetch(`${baseUrl}/api/complaints/my`);
      const res2 = await fetch(`${baseUrl}/api/complaints/c_1`);
      assert.equal(res1.status, 401);
      assert.equal(res2.status, 401);
    });
  });

  it('7. Pagination works with page and limit query params', async () => {
    await withServer(app, async (baseUrl) => {
      const page1Res = await fetch(`${baseUrl}/api/complaints/my?page=1&limit=2`, {
        headers: { Authorization: 'Bearer token-a' },
      });
      assert.equal(page1Res.status, 200);
      const page1 = await page1Res.json();
      assert.equal(page1.count, 2);
      assert.equal(page1.total, 3);
      assert.equal(page1.page, 1);
      assert.equal(page1.limit, 2);
      assert.equal(page1.totalPages, 2);
      assert.deepEqual(
        page1.complaints.map((c) => c.complaintId),
        ['c_3', 'c_2']
      );

      const page2Res = await fetch(`${baseUrl}/api/complaints/my?page=2&limit=2`, {
        headers: { Authorization: 'Bearer token-a' },
      });
      assert.equal(page2Res.status, 200);
      const page2 = await page2Res.json();
      assert.equal(page2.count, 1);
      assert.deepEqual(
        page2.complaints.map((c) => c.complaintId),
        ['c_1']
      );
    });
  });
});
