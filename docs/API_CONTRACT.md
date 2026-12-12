# CivicFix API Contract

Base URL (local development): `http://localhost:5000/api`

All protected endpoints require a valid Firebase ID token in the `Authorization` header:
```http
Authorization: Bearer <firebase_id_token>
```

Error responses use a consistent JSON shape:
```json
{
  "error": "Descriptive error message"
}
```

---

## Authentication & Authorization Requirements

1. **Firebase ID Token Verification (`verifyAuthToken`)**:
   - Every protected endpoint requires `Authorization: Bearer <firebase_id_token>`.
   - Tokens are verified server-side via Firebase Admin Auth (`getFirebaseAuth().verifyIdToken(token)`).
   - Missing, malformed, invalid, or expired tokens return `401 Unauthorized`.
2. **Trusted Role Resolution**:
   - User roles (`"citizen"` or `"admin"`) are resolved exclusively from **trusted server-side sources**: Firebase Auth custom claims (`role === "admin"` or `admin === true`) or the Firestore `users/{uid}` document.
   - Client-supplied `role` fields in request bodies or custom headers are **always ignored**.
   - Public registration creates `"citizen"` accounts only; `"admin"` accounts must be provisioned directly in Firebase Auth custom claims or Firestore `users/{uid}`.
3. **Citizen Boundaries**:
   - Citizens can only create complaints under their own verified `uid`, list their own complaints (`GET /api/complaints/my`), and read individual complaints they own (`GET /api/complaints/:id` returns `403 Forbidden` otherwise).
   - Citizens cannot set or modify `status`, `priority`, `department`, `userId`, `aiAnalysis`, or `statusHistory`.
4. **Admin Boundaries (`requireAdmin`)**:
   - `GET /api/admin/complaints` and `PATCH /api/complaints/:id/status` require `req.user.role === "admin"`, returning `403 Forbidden` for non-admin users.

---

## Endpoints Overview

| Method | Endpoint | Auth | Role | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Any | Server health check |
| `POST` | `/api/complaints` | Required | Citizen / Admin | Submit a new complaint (triggers Gemini AI analysis) |
| `GET` | `/api/complaints/my` | Required | Citizen / Admin | List complaints submitted by the authenticated user |
| `GET` | `/api/complaints/:id` | Required | Owner or Admin | Get a single complaint by ID |
| `GET` | `/api/admin/complaints` | Required | Admin only | List all complaints with optional filters |
| `PATCH` | `/api/complaints/:id/status` | Required | Admin only | Update complaint status, priority, department, and note |
| `POST` | `/api/ai/analyze-complaint` | Required | Citizen / Admin | Run Gemini AI triage analysis on complaint text |

---

## 1. Health Check

### `GET /api/health`
Checks whether the Express API server is running.

**Response `200 OK`:**
```json
{
  "status": "ok",
  "service": "civicfix-api",
  "timestamp": "2026-12-12T04:13:28.000Z",
  "uptime": 12.34
}
```

---

## 2. Create Complaint

### `POST /api/complaints`
Creates a new complaint for the authenticated user (`req.user.uid`).
- Citizens **cannot** set `status`, `priority`, `department`, `userId`, `aiAnalysis`, or `statusHistory`.
- `status` is always initialized to `"Submitted"`.
- Gemini AI analysis runs automatically to populate `aiAnalysis`, `priority`, and `department` (falling back to `"Medium"` / `"General Administration"` with `aiAnalysis: null` only if `GEMINI_API_KEY` is not configured or Gemini fails, while recording `aiError` metadata if needed).

**Request Body:**
```json
{
  "title": "Large pothole near Main Street intersection",
  "description": "Deep pothole causing vehicles to swerve dangerously near the school crossing.",
  "category": "Potholes",
  "location": {
    "address": "120 Main St, Downtown",
    "lat": 37.7749,
    "lng": -122.4194
  },
  "photoUrl": "https://firebasestorage.googleapis.com/..."
}
```
- `title` (string, required)
- `description` (string, required)
- `category` (string, optional — AI refines/confirms category)
- `location` (object or string, optional — normalized to `{ address, lat, lng }`)
- `photoUrl` (string | null, optional): HTTPS Firebase Storage download URL uploaded directly by the citizen via the Firebase client SDK to `complaints/{uid}/{filename}`. The backend validates HTTPS, Firebase Storage host, safe image extension (`.jpg`, `.jpeg`, `.png`, `.webp`), and citizen path ownership (`complaints/{req.user.uid}/...`, returning `403` if owned by another user).

**Error Responses:**
- `400 Bad Request`: Missing required fields (`title`, `description`) or invalid/unsupported `photoUrl`.
- `401 Unauthorized`: Missing or invalid Firebase ID token.
- `403 Forbidden`: `photoUrl` references another user's Firebase Storage path.

**Response `201 Created`:**
```json
{
  "success": true,
  "message": "Complaint submitted successfully.",
  "complaint": {
    "complaintId": "abc123xyz",
    "userId": "uid_citizen_1",
    "title": "Large pothole near Main Street intersection",
    "description": "Deep pothole causing vehicles to swerve dangerously near the school crossing.",
    "category": "Potholes",
    "priority": "High",
    "department": "Roads & Public Works",
    "status": "Submitted",
    "location": {
      "address": "120 Main St, Downtown",
      "lat": 37.7749,
      "lng": -122.4194
    },
    "photoUrl": "https://firebasestorage.googleapis.com/...",
    "aiAnalysis": {
      "category": "Potholes",
      "priority": "High",
      "department": "Roads & Public Works",
      "summary": "Severe pothole near a school crossing on Main Street posing a traffic hazard.",
      "reason": "High pedestrian and vehicle risk near a school zone.",
      "keywords": ["pothole", "Main Street", "school crossing", "traffic hazard"],
      "suggestedAction": "Dispatch road maintenance crew to inspect and patch the asphalt within 48 hours.",
      "similarComplaints": []
    },
    "statusHistory": [
      {
        "status": "Submitted",
        "changedBy": "uid_citizen_1",
        "role": "citizen",
        "note": "Complaint submitted by citizen.",
        "timestamp": "2026-12-12T04:20:00.000Z"
      }
    ],
    "createdAt": "2026-12-12T04:20:00.000Z",
    "updatedAt": "2026-12-12T04:20:00.000Z"
  }
}
```

**Error Responses:**
- `400 Bad Request`: Missing required fields (`title`, `description`).
- `401 Unauthorized`: Missing or invalid Firebase ID token.

---

## 3. Get My Complaints

### `GET /api/complaints/my`
Returns all complaints belonging to the authenticated user (`userId == req.user.uid`), ordered by `createdAt` descending.

**Optional Query Parameters (Pagination):**
- `page` (number, 1-indexed)
- `limit` (number, 1–100)

**Response `200 OK`:**
```json
{
  "complaints": [
    {
      "complaintId": "abc123xyz",
      "userId": "uid_citizen_1",
      "title": "Large pothole near Main Street intersection",
      "category": "Road/Pothole",
      "priority": "High",
      "department": "Public Works",
      "status": "Submitted",
      "location": {
        "address": "120 Main St, Downtown",
        "lat": 37.7749,
        "lng": -122.4194
      },
      "photoUrl": null,
      "aiAnalysis": { "...": "..." },
      "statusHistory": [ "..." ],
      "createdAt": "2026-12-12T04:20:00.000Z",
      "updatedAt": "2026-12-12T04:20:00.000Z"
    }
  ],
  "count": 1,
  "total": 1
}
```
*(When `page` or `limit` is supplied, the response also includes `page`, `limit`, and `totalPages`.)*

**Error Responses:**
- `401 Unauthorized`: Missing or invalid Firebase ID token.

---

## 4. Get Single Complaint

### `GET /api/complaints/:id`
Fetches a single complaint by `complaintId`.
- Citizens can only access complaints where `complaint.userId === req.user.uid`.
- Admins can access any complaint.

**Response `200 OK`:**
```json
{
  "complaint": {
    "complaintId": "abc123xyz",
    "userId": "uid_citizen_1",
    "title": "Large pothole near Main Street intersection",
    "description": "Deep pothole causing vehicles to swerve dangerously near the school crossing.",
    "category": "Potholes",
    "priority": "High",
    "department": "Roads & Public Works",
    "status": "Submitted",
    "location": {
      "address": "120 Main St, Downtown",
      "lat": 37.7749,
      "lng": -122.4194
    },
    "photoUrl": null,
    "aiAnalysis": { "...": "..." },
    "statusHistory": [ "..." ],
    "createdAt": "2026-12-12T04:20:00.000Z",
    "updatedAt": "2026-12-12T04:20:00.000Z"
  }
}
```

**Error Responses:**
- `401 Unauthorized`: Missing or invalid Firebase ID token.
- `403 Forbidden`: Citizen attempted to access another user's complaint.
- `404 Not Found`: Complaint ID does not exist.

---

## 5. Admin: List All Complaints

### `GET /api/admin/complaints`
Admin-only endpoint to list all complaints across all citizens, sorted newest first (`createdAt` descending), including stored `aiAnalysis`.

**Optional Query Parameters:**
- `status` (e.g. `Submitted`, `Under Review`, `Assigned`, `In Progress`, `Resolved`, `Rejected`)
- `priority` (e.g. `Low`, `Medium`, `High`, `Critical`)
- `category` (e.g. `Road/Pothole`)
- `department` (e.g. `Public Works`)
- `page` (number, 1-indexed)
- `limit` (number, 1–100)

**Response `200 OK`:**
```json
{
  "complaints": [ "..." ],
  "count": 12,
  "total": 12
}
```
*(When `page` or `limit` is supplied, the response also includes `page`, `limit`, and `totalPages`.)*

**Error Responses:**
- `401 Unauthorized`: Missing or invalid Firebase ID token.
- `403 Forbidden`: Authenticated user does not have `admin` role.

---

## 6. Admin: Update Complaint Status / Triage

### `PATCH /api/complaints/:id/status`
Admin-only endpoint to update complaint `status`, and optionally override `priority`, `department`, or `category`, while preserving `previousStatus` in `statusHistory` and keeping the original `aiAnalysis` intact.

**Request Body:**
```json
{
  "status": "In Progress",
  "priority": "Critical",
  "department": "Public Works",
  "category": "Road/Pothole",
  "note": "Repair crew dispatched to site."
}
```
- `status` (string, required): One of `"Submitted"`, `"Under Review"`, `"In Review"`, `"Assigned"`, `"In Progress"`, `"Resolved"`, `"Rejected"`
- `priority` (string, optional): One of `"Low"`, `"Medium"`, `"High"`, `"Critical"`
- `department` (string, optional): Non-empty string
- `category` (string, optional): Non-empty string
- `note` (string, optional): Admin comment recorded in `statusHistory`

**Response `200 OK`:**
```json
{
  "message": "Complaint status updated successfully.",
  "complaint": {
    "complaintId": "abc123xyz",
    "status": "In Progress",
    "priority": "Critical",
    "department": "Public Works",
    "statusHistory": [
      {
        "status": "Submitted",
        "changedBy": "uid_citizen_1",
        "role": "citizen",
        "note": "Complaint submitted by citizen.",
        "timestamp": "2026-12-12T04:20:00.000Z"
      },
      {
        "previousStatus": "Submitted",
        "status": "In Progress",
        "changedBy": "uid_admin_1",
        "role": "admin",
        "note": "Repair crew dispatched to site.",
        "timestamp": "2026-12-12T05:00:00.000Z"
      }
    ],
    "updatedAt": "2026-12-12T05:00:00.000Z"
  }
}
```

**Error Responses:**
- `400 Bad Request`: Invalid status or priority value.
- `401 Unauthorized`: Missing or invalid Firebase ID token.
- `403 Forbidden`: Authenticated user does not have `admin` role.
- `404 Not Found`: Complaint ID does not exist.

---

## 7. AI: Analyze Complaint

### `POST /api/ai/analyze-complaint`
Runs Gemini AI analysis on complaint details and returns structured triage recommendations plus similar existing complaints.

**Request Body:**
```json
{
  "title": "Broken streetlight on Elm Avenue",
  "description": "The streetlight near Elm Ave & 4th St has been completely out for 3 nights.",
  "category": "Streetlight Failures",
  "location": {
    "address": "Elm Ave & 4th St"
  }
}
```
- `title` (string, required)
- `description` (string, required)
- `category` (string, optional)
- `location` (object or string, optional)

**Response `200 OK`:**
```json
{
  "aiAnalysis": {
    "category": "Streetlight Failures",
    "priority": "High",
    "department": "Electrical",
    "summary": "Outage of streetlight at Elm Ave & 4th St lasting three nights, creating a nighttime visibility hazard.",
    "reason": "Prolonged darkness at an intersection increases pedestrian and traffic safety risks.",
    "keywords": ["streetlight", "outage", "Elm Avenue", "intersection", "safety"],
    "suggestedAction": "Assign an electrical maintenance crew to inspect the luminaire and power feed.",
    "similarComplaints": []
  }
}
```

**Error Responses:**
- `400 Bad Request`: Missing `title` or `description`.
- `401 Unauthorized`: Missing or invalid Firebase ID token.
- `503 Service Unavailable`: Gemini API key not configured or upstream Gemini error.
