# CivicFix Citizen Frontend (Member 1)

## Overview
The CivicFix citizen-facing frontend is a responsive React + Vite + Tailwind CSS application designed with a clean, Notion-inspired civic-tech interface. It connects directly to Member 2's Express backend (`http://localhost:5000/api` by default) and shared Firebase project (Authentication, Cloud Firestore, and Firebase Storage).

## Pages Created (`client/src/pages/`)
- `HomePage.jsx` — Public landing page with live backend health status (`GET /api/health`), hero CTA buttons, 3-step workflow, complaint categories, and Why CivicFix highlights.
- `LoginPage.jsx` — Firebase email/password login with client-side validation and error mapping.
- `RegisterPage.jsx` — Citizen registration (full name, email, password, confirm password) creating a Firebase Auth user and `users/{uid}` document with `role: "citizen"`.
- `CitizenDashboard.jsx` — Personalized dashboard with live summary cards (Total, Submitted, In Progress, Resolved), quick actions, and recent complaints.
- `ReportComplaint.jsx` — Full complaint submission form with category selection, manual/GPS/Leaflet OpenStreetMap location picker, optional JPG/PNG photo upload (max 5 MB), backend submission, and Gemini AI triage result display.
- `MyComplaints.jsx` — Authenticated citizen's complaint list with status filters, search by title/ID, and newest/oldest sorting.
- `TrackComplaint.jsx` — Lookup by complaint ID (`/track`) and detailed complaint tracking view (`/complaints/:id`) with resolution progress indicator, `statusHistory` timeline, location, photo, and Gemini AI analysis.
- `ProfilePage.jsx` — Citizen profile summary (name, email, account creation date, total/resolved counts) with name editing only (role is read-only).
- `NotFound.jsx` — Clean 404 fallback page.

## Components Created (`client/src/components/`)
- `Navbar.jsx`, `Footer.jsx`, `Sidebar.jsx`, `Loading.jsx`, `StatusBadge.jsx`, `ComplaintCard.jsx`, `ProtectedRoute.jsx`, `AIAnalysisCard.jsx`, `ComplaintTimeline.jsx`, `LocationPicker.jsx`.

## API Endpoints Integrated (`docs/API_CONTRACT.md`)
- `GET /api/health` — Backend health indicator on `HomePage.jsx`
- `POST /api/complaints` — Submit complaint and trigger backend Gemini AI analysis
- `GET /api/complaints/my` — Fetch logged-in citizen's complaints
- `GET /api/complaints/:id` — Fetch single complaint details and `statusHistory`
- `POST /api/ai/analyze-complaint` — Retry Gemini AI analysis if `aiAnalysis` was unavailable at submission time

All protected requests attach `Authorization: Bearer <firebase_id_token>` via `client/src/services/api.js`.

## Authentication Implementation
- `client/src/firebase/firebase.js` re-exports the shared `client/src/firebase/firebaseConfig.js` instance.
- `client/src/context/AuthContext.jsx` subscribes to `onAuthStateChanged`, loads `users/{uid}` from Firestore, and enforces `role === 'admin'` separation in `ProtectedRoute.jsx`.

## Complaint Submission & Gemini Display Workflow
1. Citizen fills in title, category, description, location, and optional photo.
2. `storageService.js` uploads any attached photo to Firebase Storage and returns `photoUrl`.
3. `complaintService.createComplaint()` sends the payload to `POST /api/complaints`.
4. Backend invokes `gemini-2.5-flash` and saves the complaint + `aiAnalysis` to Firestore.
5. `AIAnalysisCard.jsx` renders category, priority badge, suggested department, summary, reason, keywords, suggested action, and similar complaints with the preliminary disclaimer.

## How to Run
```bash
cd client
npm install
npm run dev
```
Ensure `client/.env` has `VITE_API_BASE_URL` and `VITE_FIREBASE_*` configured, and the Express server is running on port `5000`.

## Known Limitations
- Live end-to-end submission, Firebase Auth, Storage upload, and Gemini AI triage require valid `client/.env` and `server/.env` credentials at runtime.
- Admin dashboard widgets (`/admin`) are owned by Member 3 and currently render `AdminDashboardPlaceholder.jsx`.
