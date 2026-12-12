import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {
  createVerifyAuthToken,
  requireAdmin,
} from '../middleware/authMiddleware.js';
import {
  createComplaint,
  getMyComplaints,
  getComplaintById,
  listAllComplaintsAdmin,
  updateComplaintStatus,
} from '../services/complaintService.js';
import { notFoundHandler, errorHandler } from '../middleware/errorHandler.js';

function createInMemoryDb(seed = {}) {
  const store = new Map();
  for (const [colName, docs] of Object.entries(seed)) {
    const colMap = new Map();
    for (const [id, data] of Object.entries(docs)) {
      colMap.set(id, { ...data });
    }
    store.set(colName, colMap);
  }

  function getColMap(name) {
    if (!store.has(name)) store.set(name, new Map());
    return store.get(name);
  }

  let autoId = 1;

  return {
    collection(name) {
      const colMap = getColMap(name);
      return {
        doc(id = `auto_${autoId++}`) {
          return {
            id,
            async get() {
              const data = colMap.get(id);
              return {
                id,
                exists: Boolean(data),
                data: () => (data ? { ...data } : undefined),
              };
            },
            async set(data) {
              colMap.set(id, { ...data });
            },
            async update(updates) {
              const existing = colMap.get(id) || {};
              colMap.set(id, { ...existing, ...updates });
            },
          };
        },
        where(field, op, value) {
          return {
            async get() {
              const docs = [];
              for (const [id, data] of colMap.entries()) {
                if (op === '==' && data[field] === value) {
                  docs.push({ id, exists: true, data: () => ({ ...data }) });
                }
              }
              return { docs };
            },
          };
        },
        orderBy() {
          return {
            async get() {
              const docs = [];
              for (const [id, data] of colMap.entries()) {
                docs.push({ id, exists: true, data: () => ({ ...data }) });
              }
              return { docs };
            },
          };
        },
      };
    },
  };
}

function createTestApp(db, tokenMap) {
  const verifyAuth = createVerifyAuthToken({
    getAuth: () => ({
      async verifyIdToken(token) {
        if (token === 'expired-token') {
          const err = new Error('Token expired');
          err.code = 'auth/id-token-expired';
          throw err;
        }
        if (!tokenMap[token]) {
          const err = new Error('Invalid token');
          err.code = 'auth/argument-error';
          throw err;
        }
        return tokenMap[token];
      },
    }),
    getDb: () => db,
    serverTimestamp: () => '2026-12-12T05:00:00.000Z',
  });

  const app = express();
  app.use(express.json());

  app.post('/api/complaints', verifyAuth, async (req, res, next) => {
    try {
      const complaint = await createComplaint({
        user: req.user,
        ...req.body,
        db,
      });
      res.status(201).json({ complaint });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/complaints/my', verifyAuth, async (req, res, next) => {
    try {
      const result = await getMyComplaints(req.user.uid, req.query, db);
      res.status(200).json({
        complaints: result.complaints,
        count: result.complaints.length,
        total: result.total,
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

  app.get('/api/admin/complaints', verifyAuth, requireAdmin, async (req, res, next) => {
    try {
      const result = await listAllComplaintsAdmin({}, db);
      res.status(200).json({ complaints: result.complaints, count: result.complaints.length, total: result.total });
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/complaints/:id/status', verifyAuth, requireAdmin, async (req, res, next) => {
    try {
      const complaint = await updateComplaintStatus(req.params.id, req.user, req.body, db);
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

describe('Firebase Authentication & Authorization Security Cases', () => {
  const db = createInMemoryDb({
    users: {
      citizen_1: { uid: 'citizen_1', name: 'Alice', email: 'alice@example.com', role: 'citizen' },
      citizen_2: { uid: 'citizen_2', name: 'Bob', email: 'bob@example.com', role: 'citizen' },
      admin_1: { uid: 'admin_1', name: 'Admin', email: 'admin@city.gov', role: 'admin' },
    },
    complaints: {
      c_alice: {
        complaintId: 'c_alice',
        userId: 'citizen_1',
        title: 'Pothole on Oak St',
        description: 'Deep pothole',
        category: 'Road/Pothole',
        priority: 'Medium',
        department: 'Public Works',
        status: 'Submitted',
        location: { address: 'Oak St', lat: null, lng: null },
        photoUrl: null,
        aiAnalysis: null,
        statusHistory: [],
        createdAt: '2026-12-12T04:00:00.000Z',
        updatedAt: '2026-12-12T04:00:00.000Z',
      },
      c_bob: {
        complaintId: 'c_bob',
        userId: 'citizen_2',
        title: 'Broken streetlight',
        description: 'Streetlight out',
        category: 'Streetlight/Electricity',
        priority: 'High',
        department: 'Electrical',
        status: 'Submitted',
        location: { address: 'Elm St', lat: null, lng: null },
        photoUrl: null,
        aiAnalysis: null,
        statusHistory: [],
        createdAt: '2026-12-12T04:10:00.000Z',
        updatedAt: '2026-12-12T04:10:00.000Z',
      },
    },
  });

  const tokens = {
    'token-citizen-1': { uid: 'citizen_1', email: 'alice@example.com', name: 'Alice' },
    'token-citizen-2': { uid: 'citizen_2', email: 'bob@example.com', name: 'Bob' },
    'token-admin-1': { uid: 'admin_1', email: 'admin@city.gov', name: 'Admin' },
    'token-new-untrusted': { uid: 'new_user_99', email: 'new@example.com', name: 'Eve' },
  };

  const app = createTestApp(db, tokens);

  it('1. Missing token returns 401', async () => {
    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/complaints/my`);
      assert.equal(res.status, 401);
    });
  });

  it('2. Invalid token returns 401', async () => {
    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/complaints/my`, {
        headers: { Authorization: 'Bearer not-a-valid-token' },
      });
      assert.equal(res.status, 401);
      const body = await res.json();
      assert.match(body.error, /Invalid or expired/);
    });
  });

  it('3. Expired token returns 401', async () => {
    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/complaints/my`, {
        headers: { Authorization: 'Bearer expired-token' },
      });
      assert.equal(res.status, 401);
      const body = await res.json();
      assert.match(body.error, /expired/i);
    });
  });

  it('4. Citizen can access their own complaints and single complaint', async () => {
    await withServer(app, async (baseUrl) => {
      const listRes = await fetch(`${baseUrl}/api/complaints/my`, {
        headers: { Authorization: 'Bearer token-citizen-1' },
      });
      assert.equal(listRes.status, 200);
      const listBody = await listRes.json();
      assert.equal(listBody.count, 1);
      assert.equal(listBody.complaints[0].complaintId, 'c_alice');

      const itemRes = await fetch(`${baseUrl}/api/complaints/c_alice`, {
        headers: { Authorization: 'Bearer token-citizen-1' },
      });
      assert.equal(itemRes.status, 200);
      const itemBody = await itemRes.json();
      assert.equal(itemBody.complaint.userId, 'citizen_1');
    });
  });

  it("5. Citizen cannot access another citizen's complaint (403)", async () => {
    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/complaints/c_bob`, {
        headers: { Authorization: 'Bearer token-citizen-1' },
      });
      assert.equal(res.status, 403);
    });
  });

  it('6. Citizen cannot access admin endpoints (403)', async () => {
    await withServer(app, async (baseUrl) => {
      const listRes = await fetch(`${baseUrl}/api/admin/complaints`, {
        headers: { Authorization: 'Bearer token-citizen-1' },
      });
      assert.equal(listRes.status, 403);

      const patchRes = await fetch(`${baseUrl}/api/complaints/c_alice/status`, {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer token-citizen-1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'Resolved', priority: 'Critical' }),
      });
      assert.equal(patchRes.status, 403);
    });
  });

  it('7. Authorized admin can access admin endpoints and update status/priority/department', async () => {
    await withServer(app, async (baseUrl) => {
      const listRes = await fetch(`${baseUrl}/api/admin/complaints`, {
        headers: { Authorization: 'Bearer token-admin-1' },
      });
      assert.equal(listRes.status, 200);
      const listBody = await listRes.json();
      assert.equal(listBody.count, 2);

      const patchRes = await fetch(`${baseUrl}/api/complaints/c_alice/status`, {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer token-admin-1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'In Progress',
          priority: 'Critical',
          department: 'Public Works',
          note: 'Dispatched crew',
        }),
      });
      assert.equal(patchRes.status, 200);
      const patchBody = await patchRes.json();
      assert.equal(patchBody.complaint.status, 'In Progress');
      assert.equal(patchBody.complaint.priority, 'Critical');
      assert.equal(patchBody.complaint.statusHistory.length, 1);
    });
  });

  it('8. Untrusted users cannot make themselves admins or override complaint triage fields', async () => {
    await withServer(app, async (baseUrl) => {
      // Attempt to inject role='admin' via body/headers on a new user
      const createRes = await fetch(`${baseUrl}/api/complaints`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-new-untrusted',
          'Content-Type': 'application/json',
          'x-role': 'admin',
        },
        body: JSON.stringify({
          title: 'Test issue',
          description: 'Trying to escalate privilege',
          role: 'admin',
          status: 'Resolved',
          priority: 'Critical',
          department: 'Executive',
          userId: 'someone_else',
        }),
      });
      assert.equal(createRes.status, 201);
      const created = await createRes.json();
      assert.equal(created.complaint.userId, 'new_user_99');
      assert.equal(created.complaint.status, 'Submitted');
      assert.notEqual(created.complaint.department, 'Executive');

      // Verify the new user is still rejected from admin endpoints with 403
      const adminRes = await fetch(`${baseUrl}/api/admin/complaints`, {
        headers: {
          Authorization: 'Bearer token-new-untrusted',
          'x-role': 'admin',
        },
      });
      assert.equal(adminRes.status, 403);
    });
  });
});
