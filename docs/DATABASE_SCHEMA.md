# Database Schema (Cloud Firestore)

CivicFix uses a **single Cloud Firestore database** as the source of truth, alongside **Firebase Authentication** for identity and **Firebase Storage** for complaint photos.

This schema is the authoritative contract for all team members (Frontend, Backend, and AI/Admin). Do not invent additional top-level collections or rename fields without updating this document.

---

## Collections

### 1. `users`
Document ID: `uid` (matches Firebase Authentication UID)

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `uid` | `string` | Yes | Firebase Auth UID |
| `name` | `string` | Yes | Full display name of the user |
| `email` | `string` | Yes | User email address |
| `role` | `string` | Yes | `"citizen"` (default) or `"admin"` |
| `createdAt` | `timestamp` | Yes | Account creation timestamp |

---

### 2. `complaints`
Document ID: Auto-generated Firestore ID (also stored as `complaintId`)

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `complaintId` | `string` | Yes | Firestore document ID |
| `userId` | `string` | Yes | Firebase Auth UID of the submitting citizen (`users/{uid}`) |
| `title` | `string` | Yes | Short summary title of the civic issue |
| `description` | `string` | Yes | Detailed description provided by the citizen |
| `category` | `string` | Yes | Issue category (e.g. `"Potholes"`, `"Garbage"`, `"Water Leakage"`, `"Streetlight Failures"`, `"Drainage Issues"`, `"Public Safety"`, `"Other"`) |
| `priority` | `string` | Yes | `"Low"` \| `"Medium"` \| `"High"` \| `"Critical"` (assigned by AI/Admin; never writable by citizens) |
| `department` | `string` | Yes | Assigned municipal department (e.g. `"Roads & Public Works"`, `"Sanitation"`, `"Water Supply"`, `"Electrical"`, `"Stormwater & Drainage"`, `"General Administration"`) |
| `status` | `string` | Yes | `"Submitted"` \| `"In Review"` \| `"In Progress"` \| `"Resolved"` \| `"Rejected"` |
| `location` | `map` | Yes | `{ address: string, lat: number \| null, lng: number \| null }` |
| `photoUrl` | `string \| null` | No | Firebase Storage download URL of uploaded evidence photo |
| `aiAnalysis` | `map \| null` | No | Structured Gemini AI triage output (see schema below) |
| `statusHistory` | `array<map>` | Yes | Ordered audit log of status/triage transitions |
| `createdAt` | `timestamp` | Yes | Complaint creation timestamp |
| `updatedAt` | `timestamp` | Yes | Last modification timestamp |

#### `aiAnalysis` Sub-object Schema
| Field | Type | Description |
| :--- | :--- | :--- |
| `category` | `string` | AI-classified issue category |
| `priority` | `string` | AI-recommended priority (`"Low"` \| `"Medium"` \| `"High"` \| `"Critical"`) |
| `department` | `string` | AI-recommended municipal department |
| `summary` | `string` | Concise 1–2 sentence operational summary for municipal staff |
| `reason` | `string` | Explanation of why the priority and department were chosen |
| `keywords` | `array<string>` | Extracted key terms from the complaint |
| `suggestedAction` | `string` | Concrete next step for the assigned department |
| `similarComplaints` | `array<map>` | Up to 5 related existing complaints: `[{ complaintId, title, category, status, similarityReason }]` |

#### `statusHistory` Item Schema
| Field | Type | Description |
| :--- | :--- | :--- |
| `status` | `string` | New status value |
| `changedBy` | `string` | UID of the user or admin who triggered the transition |
| `role` | `string` | `"citizen"` or `"admin"` |
| `note` | `string` | Optional explanatory note |
| `timestamp` | `string` | ISO-8601 timestamp of the transition |

---

## Security Rules Summary
1. Authoritative rules are defined in [firestore.rules](../firestore.rules) and [storage.rules](../storage.rules).
2. All backend Firestore writes use modular `firebase-admin` (`firebase-admin/app`, `firebase-admin/auth`, `firebase-admin/firestore`, `firebase-admin/storage`) via `server/config/firebaseAdmin.js`, using `FieldValue.serverTimestamp()` for `createdAt` and `updatedAt` (serialized to ISO-8601 strings in API responses).
3. Citizens can only read complaints where `resource.data.userId == request.auth.uid` (both in `firestore.rules` and in `server/services/complaintService.js`).
4. Citizens cannot modify `priority`, `department`, `status`, `aiAnalysis`, `statusHistory`, or `users/{uid}.role`.
5. Only users with `role == "admin"` (via Firebase custom claim or `users/{uid}.role`) can read all complaints or update status/priority/department.
6. **Photo Storage (`storage.rules`)**: Citizens upload complaint photos directly via Firebase Client SDK to `complaints/{uid}/{fileName}` (restricted to `image/jpeg`, `image/png`, `image/webp`, `<= 5 MB`, and readable only by the owning citizen or an admin). The backend validates `photoUrl` ownership and extension on `POST /api/complaints`.
