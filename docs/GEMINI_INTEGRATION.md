# Google Gemini Integration Guide

## 1. SDK & Security Policy
- **Official SDK**: `@google/genai` (Node.js backend only).
- **API Key Security**: `GEMINI_API_KEY` must ONLY exist in `server/.env` and be read by `server/config/env.js`. Never expose it in `client/` or commit it to Git.
- **No Mock/Fake AI**: If `GEMINI_API_KEY` is missing or an API request fails, the backend must surface an explicit error or mark `aiAnalysis` as pending rather than fabricating AI responses.

## 2. Intended Role of Gemini in CivicFix
When a citizen submits a complaint, `server/services/geminiService.js` will send the complaint `title`, `description`, `category`, and optional location context to Gemini (`gemini-2.5-flash` by default) using structured JSON output to obtain:
1. `recommendedPriority`: `"Low" | "Medium" | "High" | "Critical"`
2. `recommendedDepartment`: e.g., `"Roads & Public Works"`, `"Sanitation"`, `"Water Supply"`, `"Electrical"`, `"Stormwater & Drainage"`
3. `summary`: 1–2 sentence neutral operational summary for municipal staff

## 3. Human-in-the-Loop Design
Gemini's output is stored as a recommendation in `complaints.aiAnalysis`. Administrators can accept or override the priority and department when updating the complaint.
