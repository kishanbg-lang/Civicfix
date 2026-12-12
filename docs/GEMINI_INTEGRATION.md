# Google Gemini Integration Guide

## 1. Why Gemini Is Used
CivicFix uses Google Gemini on the backend to automate initial civic complaint triage. Instead of requiring municipal staff to manually read every incoming submission before routing it, Gemini analyzes the citizen's title, description, and location to:
- Classify the issue into an allowed municipal category.
- Recommend an urgency priority (`Low`, `Medium`, `High`, `Critical`) with a clear justification.
- Route the issue to the responsible municipal department.
- Produce a concise operational summary, extracted keywords, and a suggested next action.
- Detect potentially related unresolved complaints already stored in Firestore.

## 2. Model Configuration
- **SDK**: Official `@google/genai` Node.js SDK (`server/` only).
- **Client Initialization**: `server/config/gemini.js` initializes the singleton `GoogleGenAI` client using `process.env.GEMINI_API_KEY`.
- **Default Model**: `gemini-2.5-flash` (configurable via `GEMINI_MODEL` in `server/.env`).
- **Structured Output**: Calls `ai.models.generateContent` with `responseMimeType: 'application/json'` and a strict `responseSchema` enforcing allowed enums for `category`, `priority`, and `department`.

## 3. API Key Setup & Security
1. Add your key to `server/.env` (never commit this file; `.env` and `server/.env` are in `.gitignore`):
   ```env
   GEMINI_API_KEY=your_actual_api_key
   GEMINI_MODEL=gemini-2.5-flash
   PORT=5000
   ```
2. **Never** expose `GEMINI_API_KEY` to the React frontend (`client/`) and **never** prefix it with `VITE_`.
3. All Gemini requests run exclusively on the Express backend.

## 4. Endpoint Details

### `POST /api/ai/analyze-complaint`
- **Auth**: Requires `Authorization: Bearer <firebase_id_token>`.
- **Controller**: `server/controllers/aiController.js` (`analyzeComplaintHandler`).
- **Service**: `server/services/geminiService.js` (`analyzeComplaint`).

**Request Example:**
```json
{
  "title": "Large pothole near Main Street school",
  "description": "Deep pothole right by the pedestrian crossing causing cars to swerve.",
  "location": {
    "address": "120 Main St",
    "lat": 37.7749,
    "lng": -122.4194
  }
}
```

**Response `200 OK`:**
```json
{
  "aiAnalysis": {
    "category": "Road/Pothole",
    "priority": "High",
    "department": "Public Works",
    "summary": "Large pothole near the Main Street school pedestrian crossing causing vehicles to swerve.",
    "reason": "Possible safety risk to pedestrians and vehicles near a school zone.",
    "keywords": ["pothole", "school", "Main Street", "pedestrian crossing"],
    "suggestedAction": "Inspect the road and arrange urgent asphalt repairs.",
    "similarComplaints": []
  }
}
```

## 5. How Gemini Analyzes Complaints & Similar Issue Detection
1. `geminiService.js` (`fetchUnresolvedCandidateComplaints`) retrieves up to **25** recent **unresolved** complaints (`Submitted`, `Under Review`, `In Review`, `Assigned`, `In Progress`) from Firestore, explicitly excluding `Resolved` and `Rejected` complaints.
2. **Privacy**: Only non-PII triage fields (`complaintId`, `title`, `description`, `category`, `status`, `location`) are sent to Gemini—never citizen UIDs, names, emails, or personal details.
3. The server parses the JSON output and validates every field against `ALLOWED_CATEGORIES`, `ALLOWED_PRIORITIES`, and `ALLOWED_DEPARTMENTS`, plus verifies that any `similarComplaintIds` exist in the unresolved candidate list.
4. Each returned match in `aiAnalysis.similarComplaints` contains `{ complaintId, title, category, location, status, similarityReason }`.
5. **Warning Only (No Auto-Rejection)**: Similar complaints are surfaced in `aiAnalysis.similarComplaints` as an advisory warning for staff/citizens and are never used to automatically reject a citizen's submission.

## 6. How the Application Uses the AI Result
When a citizen submits a complaint via `POST /api/complaints`:
- `complaintService.js` validates the input and calls the existing `analyzeComplaint(...)` service before writing to Firestore (preventing duplicate records on retries).
- The citizen's original `title` and `description` are preserved untouched.
- The validated AI response is stored in `complaints.aiAnalysis`, and initial `category`, `priority`, and `department` are initialized from the validated AI recommendation.
- Administrators retain full human-in-the-loop control and can override `status`, `priority`, and `department` via `PATCH /api/complaints/:id/status`.

## 7. Error Handling & Security
- **Missing/Blank Input**: Returns `400 Bad Request`.
- **Missing `GEMINI_API_KEY`**: `getGeminiClient()` throws `503 Service Unavailable` (no fake/mock AI responses are fabricated).
- **Upstream Gemini Failure / Invalid JSON**: Returns `502 Bad Gateway` on `/api/ai/analyze-complaint`. During `POST /api/complaints`, if Gemini is unavailable, the complaint is still saved with `aiAnalysis: null` and safe defaults (`Medium` / `General Administration`).
