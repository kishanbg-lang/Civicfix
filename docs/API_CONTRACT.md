# API Contract

Base URL (local development): `http://localhost:5000/api`

All protected endpoints expect `Authorization: Bearer <firebase_id_token>`.

## Health Check (Implemented)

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

## Planned Endpoints (To Be Implemented)

### Complaints
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/complaints` | Authenticated | List complaints (citizens see their own; admins see all with filters) |
| `GET` | `/api/complaints/:id` | Authenticated | Fetch single complaint details and status history |
| `POST` | `/api/complaints` | Citizen | Create a new complaint and trigger Gemini analysis |
| `PATCH` | `/api/complaints/:id/status` | Admin | Update status, priority, department, and admin notes |
| `POST` | `/api/complaints/:id/analyze` | Admin | Re-run Gemini AI analysis on a complaint |

### Analytics (Admin)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/analytics/summary` | Admin | Aggregated counts by category, priority, status, and department for Recharts |
