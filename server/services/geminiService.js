import { Type } from '@google/genai';
import { getGeminiClient, getGeminiModelName } from '../config/gemini.js';
import {
  getFirestoreDb,
  isFirebaseAdminConfigured,
} from '../config/firebaseAdmin.js';

export const ALLOWED_CATEGORIES = [
  'Road/Pothole',
  'Garbage/Sanitation',
  'Water Supply',
  'Streetlight/Electricity',
  'Drainage/Sewerage',
  'Public Safety',
  'Parks & Public Spaces',
  'Traffic & Signals',
  'Other',
];

export const ALLOWED_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const ALLOWED_DEPARTMENTS = [
  'Public Works',
  'Sanitation',
  'Water Supply',
  'Electrical',
  'Stormwater & Drainage',
  'Public Safety',
  'Parks & Recreation',
  'Traffic Engineering',
  'General Administration',
];

const UNRESOLVED_STATUSES = [
  'Submitted',
  'Under Review',
  'In Review',
  'Assigned',
  'In Progress',
];
const MAX_CANDIDATE_COMPLAINTS = 25;
const COMPLAINTS_COLLECTION = 'complaints';

const ANALYSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    category: {
      type: Type.STRING,
      enum: ALLOWED_CATEGORIES,
      description: 'Allowed civic issue category',
    },
    priority: {
      type: Type.STRING,
      enum: ALLOWED_PRIORITIES,
      description: 'Urgency level: Low, Medium, High, or Critical',
    },
    department: {
      type: Type.STRING,
      enum: ALLOWED_DEPARTMENTS,
      description: 'Responsible municipal department',
    },
    summary: {
      type: Type.STRING,
      description: '1-2 sentence neutral operational summary for municipal staff',
    },
    reason: {
      type: Type.STRING,
      description: 'Brief explanation of why this priority and department were chosen',
    },
    keywords: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 6 relevant keywords extracted from the complaint',
    },
    suggestedAction: {
      type: Type.STRING,
      description: 'Concrete recommended next action for the assigned department',
    },
    similarComplaintIds: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          complaintId: { type: Type.STRING },
          similarityReason: { type: Type.STRING },
        },
        required: ['complaintId', 'similarityReason'],
      },
      description:
        'IDs of any similar unresolved complaints from the candidate list',
    },
  },
  required: [
    'category',
    'priority',
    'department',
    'summary',
    'reason',
    'keywords',
    'suggestedAction',
    'similarComplaintIds',
  ],
};

/**
 * Fetches recent unresolved complaints from Firestore for duplicate/similarity detection.
 * Excludes Resolved/Rejected complaints and strips all citizen PII.
 */
export async function fetchUnresolvedCandidateComplaints(
  limit = MAX_CANDIDATE_COMPLAINTS,
  dbOverride = null
) {
  if (!dbOverride && !isFirebaseAdminConfigured()) {
    return [];
  }

  try {
    const db = dbOverride || getFirestoreDb();
    const snapshot = await db
      .collection(COMPLAINTS_COLLECTION)
      .where('status', 'in', UNRESOLVED_STATUSES)
      .limit(limit)
      .get();

    return snapshot.docs
      .map((doc) => {
        const data = doc.data();
        return {
          complaintId: data.complaintId || doc.id,
          title: String(data.title || '').slice(0, 150),
          description: String(data.description || '').slice(0, 300),
          category: data.category || '',
          status: data.status || 'Submitted',
          location: data.location?.address || '',
        };
      })
      .filter((c) => UNRESOLVED_STATUSES.includes(c.status));
  } catch {
    return [];
  }
}

function buildPrompt({ title, description, category, location, candidates }) {
  const locationText =
    typeof location === 'string'
      ? location
      : location?.address || 'Not specified';

  const candidatesSection =
    candidates.length > 0
      ? `\nExisting unresolved complaints (use ONLY these complaintId values in similarComplaintIds if genuinely similar):\n${JSON.stringify(candidates, null, 2)}`
      : '\nExisting unresolved complaints: None.';

  return `You are a municipal civic-issue triage assistant for CivicFix.
Analyze the following citizen complaint and classify it accurately for city staff.

Allowed categories: ${ALLOWED_CATEGORIES.join(', ')}
Allowed priorities: ${ALLOWED_PRIORITIES.join(', ')}
Allowed departments: ${ALLOWED_DEPARTMENTS.join(', ')}

Complaint Details:
- Title: ${title}
- Description: ${description}
- Citizen-selected Category: ${category || 'Not specified'}
- Location: ${locationText}
${candidatesSection}

Return structured JSON matching the schema. Keep the summary neutral and operational.`;
}

function normalizeAnalysisResult(raw, candidates) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    const err = new Error('Gemini returned an invalid JSON structure.');
    err.statusCode = 502;
    throw err;
  }

  const candidateMap = new Map(
    candidates.map((c) => [c.complaintId, c])
  );

  const category = ALLOWED_CATEGORIES.includes(raw.category)
    ? raw.category
    : 'Other';
  const priority = ALLOWED_PRIORITIES.includes(raw.priority)
    ? raw.priority
    : 'Medium';
  const department = ALLOWED_DEPARTMENTS.includes(raw.department)
    ? raw.department
    : 'General Administration';

  const similarComplaints = Array.isArray(raw.similarComplaintIds)
    ? raw.similarComplaintIds
        .filter((item) => item && candidateMap.has(item.complaintId))
        .slice(0, 5)
        .map((item) => {
          const matched = candidateMap.get(item.complaintId);
          return {
            complaintId: matched.complaintId,
            title: matched.title,
            category: matched.category,
            location: matched.location,
            status: matched.status,
            similarityReason: String(
              item.similarityReason || 'Similar unresolved issue'
            ).trim(),
          };
        })
    : [];

  return {
    category,
    priority,
    department,
    summary: String(raw.summary || '').trim(),
    reason: String(raw.reason || '').trim(),
    keywords: Array.isArray(raw.keywords)
      ? raw.keywords.map((k) => String(k).trim()).filter(Boolean).slice(0, 8)
      : [],
    suggestedAction: String(raw.suggestedAction || '').trim(),
    similarComplaints,
  };
}

/**
 * Analyzes a civic complaint using Google Gemini (@google/genai) with structured JSON output.
 * Supports both positional `(title, description, location, options)` and object `({ title, description, location, category, existingComplaints })` calls.
 */
export async function analyzeComplaint(
  titleOrParams,
  descriptionArg,
  locationArg = null,
  optionsArg = {}
) {
  let title;
  let description;
  let location;
  let category;
  let existingComplaints;
  let dbOverride = null;
  let geminiClientOverride = null;

  if (
    titleOrParams &&
    typeof titleOrParams === 'object' &&
    !Array.isArray(titleOrParams)
  ) {
    ({
      title,
      description,
      location = null,
      category = '',
      existingComplaints = null,
      db: dbOverride = null,
      geminiClient: geminiClientOverride = null,
    } = titleOrParams);
  } else {
    title = titleOrParams;
    description = descriptionArg;
    location = locationArg;
    category = optionsArg?.category || '';
    existingComplaints = optionsArg?.existingComplaints || null;
    dbOverride = optionsArg?.db || null;
    geminiClientOverride = optionsArg?.geminiClient || null;
  }

  if (!title || !String(title).trim() || !description || !String(description).trim()) {
    const error = new Error(
      'Both title and description are required for AI analysis.'
    );
    error.statusCode = 400;
    throw error;
  }

  const ai = geminiClientOverride || getGeminiClient();
  const model = getGeminiModelName();
  const candidates = Array.isArray(existingComplaints)
    ? existingComplaints
    : await fetchUnresolvedCandidateComplaints(MAX_CANDIDATE_COMPLAINTS, dbOverride);

  const prompt = buildPrompt({
    title: String(title).trim(),
    description: String(description).trim(),
    category,
    location,
    candidates,
  });

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: ANALYSIS_RESPONSE_SCHEMA,
        temperature: 0.2,
      },
    });

    const text = response?.text;
    if (!text) {
      const err = new Error('Gemini returned an empty response.');
      err.statusCode = 502;
      throw err;
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      const err = new Error('Gemini returned non-JSON output.');
      err.statusCode = 502;
      throw err;
    }

    return normalizeAnalysisResult(parsed, candidates);
  } catch (err) {
    if (err.statusCode) {
      throw err;
    }
    const wrapped = new Error(`Gemini AI analysis failed: ${err.message}`);
    wrapped.statusCode = 502;
    throw wrapped;
  }
}
