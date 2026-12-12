# Database Schema (Cloud Firestore)

CivicFix uses a **single Cloud Firestore database** as the source of truth.

## Collections

### 1. `users`
Document ID: `uid` (matches Firebase Authentication UID)

| Field | Type | Description |
| :--- | :--- | :--- |
| `uid` | `string` | Firebase Auth UID |
| `name` | `string` | Full name of user |
| `email` | `string` | User email address |
| `role` | `string` | `"citizen"` or `"admin"` |
| `department` | `string \| null` | Assigned municipal department (for admins/staff) |
| `createdAt` | `timestamp` | Account creation time |

### 2. `complaints`
Document ID: Auto-generated Firestore ID

| Field | Type | Description |
| :--- | :--- | :--- |
| `title` | `string` | Short title of the issue |
| `description` | `string` | Detailed citizen description |
| `category` | `string` | e.g., `"Potholes"`, `"Garbage"`, `"Water Leakage"`, `"Streetlight Failures"`, `"Drainage Issues"` |
| `status` | `string` | `"Submitted"`, `"In Review"`, `"In Progress"`, `"Resolved"`, `"Rejected"` |
| `priority` | `string` | `"Low"`, `"Medium"`, `"High"`, `"Critical"` |
| `department` | `string` | Assigned department (e.g., `"Roads & Public Works"`, `"Sanitation"`, `"Water Supply"`, `"Electrical"`, `"Stormwater & Drainage"`) |
| `location` | `map` | `{ lat: number, lng: number, address: string }` |
| `imageUrl` | `string \| null` | Firebase Storage download URL |
| `citizenId` | `string` | Reference to `users/{uid}` |
| `aiAnalysis` | `map \| null` | `{ recommendedPriority, recommendedDepartment, summary, analyzedAt, model }` |
| `adminNotes` | `string` | Latest note from administrator |
| `createdAt` | `timestamp` | Submission timestamp |
| `updatedAt` | `timestamp` | Last update timestamp |

### 3. `complaints/{complaintId}/statusHistory` (Subcollection)
Tracks audit history of status transitions.

| Field | Type | Description |
| :--- | :--- | :--- |
| `status` | `string` | New status value |
| `changedBy` | `string` | UID of user/admin who updated the status |
| `note` | `string` | Optional comment |
| `timestamp` | `timestamp` | Time of status change |
