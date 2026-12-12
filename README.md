# CivicFix – Intelligent Public Complaint Management System

CivicFix is a full-stack web application where citizens can report public infrastructure and civic issues—such as potholes, garbage accumulation, water leakage, streetlight failures, and drainage problems—with geolocation and photo evidence. Google Gemini AI assists by analyzing complaint details, recommending priority and the responsible municipal department, and generating concise issue summaries for administrators.

## Tech Stack

- **Frontend (`client/`)**: React, Vite, JavaScript, Tailwind CSS, React Router, Axios, Recharts, Leaflet & OpenStreetMap, Firebase Web SDK
- **Backend (`server/`)**: Node.js, Express, Firebase Admin SDK (Firestore, Auth, Storage), Google Gemini API (`@google/genai`)

## Project Structure

```text
CivicFix/
├── client/          # React + Vite frontend
├── server/          # Node.js + Express backend
├── docs/            # Architecture, schema, API, AI, and team docs
├── .env.example     # Reference environment variables for client and server
├── .gitignore       # Git ignore rules
└── package.json     # Convenience scripts for running client and server
```

## Quick Start

Frontend and backend are independently runnable.

### 1. Run Setup & Configure Environment Variables

- Run `npm run setup` from the repository root to install dependencies and generate `server/.env` and `client/.env` (without overwriting existing files).
- Fill in your team's Firebase Web SDK config in `client/.env`, `GEMINI_API_KEY` in `server/.env`, and place `serviceAccountKey.json` at `server/config/serviceAccountKey.json`.

### 2. Run the Backend (`server/`)

```bash
cd server
npm install
npm run dev
```

Health check endpoint: `GET http://localhost:5000/api/health`

Run backend tests (`server/`):
```bash
node --test tests/*.test.js
```

### 3. Run the Frontend (`client/`)

```bash
cd client
npm install
npm run dev
```

Frontend dev server: `http://localhost:5173`

## Google Gemini AI Integration

CivicFix uses the official `@google/genai` SDK on the Express backend (`server/config/gemini.js`, `server/services/geminiService.js`) to triage incoming citizen complaints:
- **Why Gemini is used**: Automatically classifies complaint `category`, `priority`, and `department`, generates a neutral operational `summary`, `reason`, `keywords`, and `suggestedAction`, and flags potentially related unresolved complaints from Firestore.
- **Configuration**: Set `GEMINI_API_KEY` and `GEMINI_MODEL` (default `gemini-2.5-flash`) in `server/.env`. Never expose `GEMINI_API_KEY` in `client/` or with a `VITE_` prefix.
- **Endpoints**:
  - `POST /api/ai/analyze-complaint` — Analyzes `{ title, description, location }` and returns validated structured JSON (`400` on missing fields, `503` if API key is unconfigured, `502` on upstream AI errors).
  - `POST /api/complaints` — Runs Gemini analysis on submission, preserves the original citizen description, stores the result in `complaints.aiAnalysis`, and never auto-rejects similar complaints. Administrators can override `priority` and `department` via `PATCH /api/complaints/:id/status`.

See [Gemini Integration](docs/GEMINI_INTEGRATION.md) for full request/response examples and security details.

## Documentation

- [Project Overview](docs/PROJECT_OVERVIEW.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [API Contract](docs/API_CONTRACT.md)
- [Gemini Integration](docs/GEMINI_INTEGRATION.md)
- [Team Assignment](docs/TEAM_ASSIGNMENT.md)
- [Demo Guide](docs/DEMO_GUIDE.md)
