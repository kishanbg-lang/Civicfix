import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {
  createVerifyAuthToken,
  requireAdmin,
} from '../middleware/authMiddleware.js';
import {
  listAllComplaintsAdmin,
  updateComplaintStatus,
} from '../services/complaintService.js';
import { notFoundHandler, errorHandler } from '../middleware/errorHandler.js';

function createSeededAdminDb() {
  const users = new Map([
    ['citizen_1', { uid: 'citizen_1', name: 'Alice', email: 'a@example.com', role: 'citizen' }],
    ['admin_1', { uid: 'admin_1', name: 'Admin', email: 'admin@city.gov', role: 'admin' }],
  ]);

  const complaints = new Map([
    [
      'c_1',
      {
        complaintId: 'c_1',
        userId: 'citizen_1',
        title: 'Pothole near school',
        description: 'Large pothole',
        category: 'Road/Pothole',
        priority: 'High',
        department: 'Public Works',
        status: 'Submitted',
        location: { address: 'Main Rd', lat: null, lng: null },
        photoUrl: null,
        aiAnalysis: {
          category: 'Road/Pothole',
          priority: 'High',
          department: 'Public Works',
          summary: 'Large pothole near school.',
          reason: 'Safety hazard.',
          keywords: ['pothole', 'school'],
          suggestedAction: 'Patch asphalt.',
          similarComplaints: [],
        },
        statusHistory: [
          {
            status: 'Submitted',
            changedBy: 'citizen_1',
            role: 'citizen',
            note: 'Complaint submitted by citizen.',
            timestamp: '2026-12-12T01:00:00.000Z',
          },
        ],
        createdAt: '2026-12-12T01:00:00.000Z',
        updatedAt: '2026-12-12T01:00:00.000Z',
      },
    ],
    [
      'c_2',
      {
        complaintId: 'c_2',
        userId: 'citizen_1',
        title: 'Overflowing bin',
        description: 'Garbage pile',
        category: 'Garbage/Sanitation',
        priority: 'Medium',
        department: 'Sanitation',
        status: 'Under Review',
        location: { address: 'Market Rd', lat: null, lng: null },
        photoUrl: null,
        aiAnalysis: {
          category: 'Garbage/Sanitation',
          priority: 'Medium',
          department: 'Sanitation',
          summary: 'Overflowing bin at Market Rd.',
          reason: 'Sanitation buildup.',
          keywords: ['garbage'],
          suggestedAction: 'Clear bin.',
          similarComplaints: [],
        },
        statusHistory: [],
        createdAt: '2026-12-12T02:00:00.000Z',
        updatedAt: '2026-12-12T02:00:00.000Z',
      },
    ],
    [
      'c_3',
      {
        complaintId: 'c_3',
        userId: 'citizen_1',
        title: 'Streetlight out',
        description: 'Dark lane',
        category: 'Streetlight/Electricity',
        priority: 'Critical',
        department: 'Electrical',
        status: 'In Progress',
        location: { address: '5th Cross', lat: null, lng: null },
        photoUrl: null,
        aiAnalysis: null,
        statusHistory: [],
        createdAt: '2026-12-12T03:00:00.000Z',
        updatedAt: '2026-12-12T03:00:00.000Z',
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
            async update(updates) {
              const existing = col.get(id) || {};
              col.set(id, { ...existing, ...updates });
            },
          };
        },
        orderBy() {
          return {
            async get() {
              const docs = [];
              for (const [id, data] of col.entries()) {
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

function buildAdminTestApp() {
  const db = createSeededAdminDb();
  const tokens = {
    'token-admin': { uid: 'admin_1', email: 'admin@city.gov', name: 'Admin' },
    'token-citizen': { uid: 'citizen_1', email: 'a@example.com', name: 'Alice' },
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

  app.get('/api/admin/complaints', verifyAuth, requireAdmin, async (req, res, next) => {
    try {
      const { status, priority, category, department, page, limit } = req.query;
      const result = await listAllComplaintsAdmin(
        { status, priority, category, department, page, limit },
        db
      );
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

  app.patch('/api/complaints/:id/status', verifyAuth, requireAdmin, async (req, res, next) => {
    try {
      const complaint = await updateComplaintStatus(
        req.params.id,
        req.user,
        req.body || {},
        db
      );
      res.status(200).json({
        message: 'Complaint status updated successfully.',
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

describe('Admin Complaint Management APIs', () => {
  const app = buildAdminTestApp();

  it('1. Admin retrieves all complaints sorted newest first with aiAnalysis and pagination', async () => {
    await withServer(app, async (baseUrl) => {
      const allRes = await fetch(`${baseUrl}/api/admin/complaints`, {
        headers: { Authorization: 'Bearer token-admin' },
      });
      assert.equal(allRes.status, 200);
      const allBody = await allRes.json();
      assert.equal(allBody.count, 3);
      assert.deepEqual(
        allBody.complaints.map((c) => c.complaintId),
        ['c_3', 'c_2', 'c_1']
      );
      assert.equal(allBody.complaints[2].aiAnalysis.department, 'Public Works');

      const pageRes = await fetch(`${baseUrl}/api/admin/complaints?page=1&limit=2`, {
        headers: { Authorization: 'Bearer token-admin' },
      });
      assert.equal(pageRes.status, 200);
      const pageBody = await pageRes.json();
      assert.equal(pageBody.count, 2);
      assert.equal(pageBody.total, 3);
      assert.equal(pageBody.totalPages, 2);
    });
  });

  it('2. Admin filters complaints by status, category, priority, and department', async () => {
    await withServer(app, async (baseUrl) => {
      const res = await fetch(
        `${baseUrl}/api/admin/complaints?status=Under%20Review&category=Garbage%2FSanitation&priority=Medium&department=Sanitation`,
        { headers: { Authorization: 'Bearer token-admin' } }
      );
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.count, 1);
      assert.equal(body.complaints[0].complaintId, 'c_2');
    });
  });

  it('3-6. Admin changes status, records previousStatus in statusHistory, overrides priority/department/category, and preserves aiAnalysis', async () => {
    await withServer(app, async (baseUrl) => {
      const res1 = await fetch(`${baseUrl}/api/complaints/c_1/status`, {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer token-admin',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'Assigned',
          priority: 'Critical',
          department: 'Traffic Engineering',
          category: 'Traffic & Signals',
          note: 'Assigned to traffic crew due to school zone.',
        }),
      });
      assert.equal(res1.status, 200);
      const body1 = await res1.json();

      assert.equal(body1.complaint.status, 'Assigned');
      assert.equal(body1.complaint.priority, 'Critical');
      assert.equal(body1.complaint.department, 'Traffic Engineering');
      assert.equal(body1.complaint.category, 'Traffic & Signals');

      // Status history preserves previousStatus
      assert.equal(body1.complaint.statusHistory.length, 2);
      assert.equal(body1.complaint.statusHistory[1].previousStatus, 'Submitted');
      assert.equal(body1.complaint.statusHistory[1].status, 'Assigned');
      assert.equal(body1.complaint.statusHistory[1].changedBy, 'admin_1');

      // Original Gemini aiAnalysis recommendation remains untouched
      assert.equal(body1.complaint.aiAnalysis.priority, 'High');
      assert.equal(body1.complaint.aiAnalysis.department, 'Public Works');
      assert.equal(body1.complaint.aiAnalysis.category, 'Road/Pothole');

      // Second transition preserves Assigned -> Resolved
      const res2 = await fetch(`${baseUrl}/api/complaints/c_1/status`, {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer token-admin',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'Resolved',
          note: 'Repair completed.',
        }),
      });
      assert.equal(res2.status, 200);
      const body2 = await res2.json();
      assert.equal(body2.complaint.statusHistory.length, 3);
      assert.equal(body2.complaint.statusHistory[2].previousStatus, 'Assigned');
      assert.equal(body2.complaint.statusHistory[2].status, 'Resolved');
    });
  });

  it('7. Citizen receives 403 for admin operations', async () => {
    await withServer(app, async (baseUrl) => {
      const listRes = await fetch(`${baseUrl}/api/admin/complaints`, {
        headers: { Authorization: 'Bearer token-citizen' },
      });
      assert.equal(listRes.status, 403);

      const patchRes = await fetch(`${baseUrl}/api/complaints/c_1/status`, {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer token-citizen',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'Resolved' }),
      });
      assert.equal(patchRes.status, 403);
    });
  });

  it('8. Invalid status, priority, or empty department returns 400', async () => {
    await withServer(app, async (baseUrl) => {
      const badStatus = await fetch(`${baseUrl}/api/complaints/c_1/status`, {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer token-admin',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'FakeStatus' }),
      });
      assert.equal(badStatus.status, 400);

      const badPriority = await fetch(`${baseUrl}/api/complaints/c_1/status`, {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer token-admin',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'Under Review', priority: 'Extreme' }),
      });
      assert.equal(badPriority.status, 400);

      const emptyDept = await fetch(`${baseUrl}/api/complaints/c_1/status`, {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer token-admin',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'Under Review', department: '   ' }),
      });
      assert.equal(emptyDept.status, 400);
    });
  });
});
