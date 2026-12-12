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

### 1. Configure Environment Variables

- Copy server variables from `.env.example` into `server/.env`.
- Copy `VITE_*` variables from `.env.example` into `client/.env`.

### 2. Run the Backend (`server/`)

```bash
cd server
npm install
npm run dev
```

Health check endpoint: `GET http://localhost:5000/api/health`

### 3. Run the Frontend (`client/`)

```bash
cd client
npm install
npm run dev
```

Frontend dev server: `http://localhost:5173`

## Documentation

- [Project Overview](docs/PROJECT_OVERVIEW.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [API Contract](docs/API_CONTRACT.md)
- [Gemini Integration](docs/GEMINI_INTEGRATION.md)
- [Team Assignment](docs/TEAM_ASSIGNMENT.md)
- [Demo Guide](docs/DEMO_GUIDE.md)
