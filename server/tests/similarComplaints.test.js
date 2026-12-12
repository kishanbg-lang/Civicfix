import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeComplaint,
  fetchUnresolvedCandidateComplaints,
} from '../services/geminiService.js';
import { createComplaint } from '../services/complaintService.js';

function createSeededSimilarityDb() {
  const complaints = new Map([
    [
      'c_open_1',
      {
        complaintId: 'c_open_1',
        userId: 'private_uid_999',
        citizenName: 'Secret Name',
        citizenEmail: 'secret@example.com',
        title: 'Large pothole near Main Road school',
        description: 'Deep pothole near school gate',
        category: 'Road/Pothole',
        status: 'Submitted',
        location: { address: 'Main Road, Mysuru', lat: null, lng: null },
      },
    ],
    [
      'c_resolved_1',
      {
        complaintId: 'c_resolved_1',
        userId: 'private_uid_888',
        title: 'Large pothole near Main Road school (old)',
        description: 'Already repaired last month',
        category: 'Road/Pothole',
        status: 'Resolved',
        location: { address: 'Main Road, Mysuru', lat: null, lng: null },
      },
    ],
    [
      'c_rejected_1',
      {
        complaintId: 'c_rejected_1',
        userId: 'private_uid_777',
        title: 'Duplicate pothole report',
        description: 'Rejected report',
        category: 'Road/Pothole',
        status: 'Rejected',
        location: { address: 'Main Road, Mysuru', lat: null, lng: null },
      },
    ],
  ]);

  let autoId = 1;
  return {
    complaints,
    collection(name) {
      assert.equal(name, 'complaints');
      return {
        doc(id = `new_${autoId++}`) {
          return {
            id,
            async set(data) {
              complaints.set(id, { ...data });
            },
          };
        },
        where(field, op, values) {
          assert.equal(field, 'status');
          assert.equal(op, 'in');
          return {
            limit(n) {
              return {
                async get() {
                  const docs = [];
                  for (const [id, data] of complaints.entries()) {
                    if (values.includes(data.status)) {
                      docs.push({ id, data: () => ({ ...data }) });
                      if (docs.length >= n) break;
                    }
                  }
                  return { docs };
                },
              };
            },
          };
        },
      };
    },
  };
}

describe('Similar Unresolved Complaint Detection', () => {
  it('1. Returns empty similarComplaints when no unresolved candidates match', async () => {
    const db = createSeededSimilarityDb();
    const mockGeminiClient = {
      models: {
        async generateContent() {
          return {
            text: JSON.stringify({
              category: 'Water Supply',
              priority: 'Medium',
              department: 'Water Supply',
              summary: 'Pipe leak on 4th Cross.',
              reason: 'Water wastage.',
              keywords: ['water', 'leak'],
              suggestedAction: 'Inspect valve.',
              similarComplaintIds: [],
            }),
          };
        },
      },
    };

    const result = await analyzeComplaint(
      'Water leak on 4th Cross',
      'Clean water leaking from pipe.',
      '4th Cross, Mysuru',
      { db, geminiClient: mockGeminiClient }
    );

    assert.deepEqual(result.similarComplaints, []);
  });

  it('2, 3 & 5. Returns matching unresolved complaint with required fields and strips all citizen PII', async () => {
    const db = createSeededSimilarityDb();
    let capturedPrompt = '';

    const mockGeminiClient = {
      models: {
        async generateContent({ contents }) {
          capturedPrompt = contents;
          return {
            text: JSON.stringify({
              category: 'Road/Pothole',
              priority: 'High',
              department: 'Public Works',
              summary: 'Pothole reported near Main Road school.',
              reason: 'Risk to students and vehicles.',
              keywords: ['pothole', 'school', 'Main Road'],
              suggestedAction: 'Patch asphalt.',
              similarComplaintIds: [
                {
                  complaintId: 'c_open_1',
                  similarityReason: 'Same pothole hazard on Main Road near school.',
                },
              ],
            }),
          };
        },
      },
    };

    const result = await analyzeComplaint(
      'Dangerous pothole at school entrance',
      'Vehicles swerving near Main Road school.',
      'Main Road, Mysuru',
      { db, geminiClient: mockGeminiClient }
    );

    // 5. No citizen PII sent to Gemini
    assert.equal(capturedPrompt.includes('private_uid_999'), false);
    assert.equal(capturedPrompt.includes('Secret Name'), false);
    assert.equal(capturedPrompt.includes('secret@example.com'), false);

    // 2 & 3. Match includes complaintId, category, location, status, similarityReason
    assert.equal(result.similarComplaints.length, 1);
    const match = result.similarComplaints[0];
    assert.equal(match.complaintId, 'c_open_1');
    assert.equal(match.category, 'Road/Pothole');
    assert.equal(match.location, 'Main Road, Mysuru');
    assert.equal(match.status, 'Submitted');
    assert.match(match.similarityReason, /Main Road/);
    assert.equal(match.userId, undefined);
    assert.equal(match.citizenEmail, undefined);
  });

  it('4. Excludes Resolved and Rejected complaints from unresolved candidates', async () => {
    const db = createSeededSimilarityDb();
    const candidates = await fetchUnresolvedCandidateComplaints(25, db);

    assert.equal(candidates.length, 1);
    assert.equal(candidates[0].complaintId, 'c_open_1');

    // Even if Gemini hallucinates a resolved ID, normalizeAnalysisResult filters it out
    const mockGeminiClient = {
      models: {
        async generateContent() {
          return {
            text: JSON.stringify({
              category: 'Road/Pothole',
              priority: 'High',
              department: 'Public Works',
              summary: 'Pothole report.',
              reason: 'Traffic hazard.',
              keywords: ['pothole'],
              suggestedAction: 'Repair road.',
              similarComplaintIds: [
                { complaintId: 'c_resolved_1', similarityReason: 'Resolved match' },
                { complaintId: 'c_rejected_1', similarityReason: 'Rejected match' },
              ],
            }),
          };
        },
      },
    };

    const result = await analyzeComplaint(
      'Pothole near school',
      'Pothole on Main Road.',
      'Main Road, Mysuru',
      { db, geminiClient: mockGeminiClient }
    );

    assert.deepEqual(result.similarComplaints, []);
  });

  it('6. Stores similarComplaints in aiAnalysis and never auto-rejects the new complaint', async () => {
    const db = createSeededSimilarityDb();

    const complaint = await createComplaint({
      user: { uid: 'citizen_submitter', role: 'citizen' },
      title: 'Pothole near Main Road school gate',
      description: 'Large crater near school entrance.',
      location: 'Main Road, Mysuru',
      db,
      geminiConfigured: () => true,
      analyzer: async (params) =>
        analyzeComplaint({
          ...params,
          geminiClient: {
            models: {
              async generateContent() {
                return {
                  text: JSON.stringify({
                    category: 'Road/Pothole',
                    priority: 'High',
                    department: 'Public Works',
                    summary: 'Pothole near school gate.',
                    reason: 'Student safety risk.',
                    keywords: ['pothole', 'school'],
                    suggestedAction: 'Dispatch road crew.',
                    similarComplaintIds: [
                      {
                        complaintId: 'c_open_1',
                        similarityReason: 'Matches existing unresolved pothole on Main Road.',
                      },
                    ],
                  }),
                };
              },
            },
          },
        }),
    });

    assert.equal(complaint.status, 'Submitted');
    assert.equal(complaint.aiAnalysis.similarComplaints.length, 1);
    assert.equal(complaint.aiAnalysis.similarComplaints[0].complaintId, 'c_open_1');
  });
});
