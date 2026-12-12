# Project Overview: CivicFix

## 1. Problem Statement
Citizens often struggle to report local civic issues (potholes, uncollected garbage, water pipe leaks, broken streetlights, blocked drains) through fragmented channels, while municipal administrators spend significant manual effort categorizing, prioritizing, and routing incoming complaints.

## 2. Solution Summary
**CivicFix** is an intelligent public complaint management platform that connects citizens and municipal administrators through a unified web application:
- **Citizen Portal**: Submit complaints with category, description, photo upload (Firebase Storage), and pinpointed map coordinates (Leaflet + OpenStreetMap), then track resolution status.
- **AI Triage Layer**: Server-side integration with the Google Gemini API (`@google/genai`) analyzes each complaint to suggest priority (`Low`, `Medium`, `High`, `Critical`), recommend the responsible department, and produce a concise summary.
- **Admin Dashboard**: Review complaints on interactive maps and charts (Recharts), update complaint status, assign departments, and override AI recommendations when needed.

## 3. Core Architecture
- **Single Database**: Cloud Firestore (accessed via Firebase Admin SDK on the backend, and scoped client reads/auth via Firebase Web SDK where appropriate).
- **Authentication**: Firebase Authentication with role differentiation (`citizen` vs `admin`).
- **Separation of Concerns**:
  - `client/` is a standalone Vite + React SPA that communicates with `server/` over REST (`Axios`) and never stores server secrets or AI API keys.
  - `server/` is a standalone Express API server that owns Gemini API calls and privileged Firestore/Admin operations.
