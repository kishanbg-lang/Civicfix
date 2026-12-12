# Team Assignment Plan

Use this template to coordinate work across team members without merge conflicts.

| Member | Focus Area | Primary Directories | Key Responsibilities |
| :--- | :--- | :--- | :--- |
| **Member 1** | Backend & Gemini AI | `server/config/`, `server/services/`, `server/controllers/` | Express routes, Firebase Admin setup, `@google/genai` integration |
| **Member 2** | Auth & Citizen Flow | `client/src/firebase/`, `client/src/context/`, `client/src/pages/` | Firebase Auth, complaint submission form, image upload, status tracking |
| **Member 3** | Maps & Geolocation | `client/src/components/`, `client/src/utils/` | Leaflet + OpenStreetMap picker, cluster/marker map views |
| **Member 4** | Admin Dashboard & Docs | `client/src/components/admin/`, `docs/` | Admin triage table, Recharts analytics, testing & demo preparation |

## Git Workflow Guidelines
1. Pull latest `main` before starting a new feature branch (`git checkout -b feat/<short-name>`).
2. Keep `client/` and `server/` changes modular.
3. Never commit `.env` or Firebase service account JSON files.
