# Demo Guide

## Pre-Demo Checklist
1. Ensure Node.js (v20+) is installed.
2. Verify `server/.env` contains valid `GEMINI_API_KEY` and Firebase Admin credentials.
3. Verify `client/.env` contains valid `VITE_FIREBASE_*` and `VITE_API_BASE_URL` values.
4. Start backend and frontend in separate terminals:
   - Terminal 1: `cd server && npm run dev`
   - Terminal 2: `cd client && npm run dev`

## Suggested Demo Flow (Final App)
1. **System Health Check**: Open the homepage / `/api/health` to confirm backend connectivity.
2. **Citizen Login & Report**: Sign in as a citizen, drop a pin on the OpenStreetMap map, upload a photo, and submit a sample pothole or water leakage complaint.
3. **Gemini AI Triage**: Show the AI-generated summary, recommended department, and priority badge stored in Firestore.
4. **Admin Review & Analytics**: Sign in as an admin, inspect the Recharts breakdown and complaint map, and update the complaint status to `In Progress` or `Resolved`.
