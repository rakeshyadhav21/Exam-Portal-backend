# Exam Portal Backend

Node.js + Express + MongoDB REST API for the Exam Portal frontend.

## Requirements
- Node.js 20+
- MongoDB 6+
- Optional Judge0-compatible code runner for coding questions

## Setup
1. Copy `.env.example` to `.env` and configure secrets/MongoDB.
2. Run `npm install`.
3. Run `npm run dev` (API defaults to `http://localhost:5000/api/v1`).
4. Configure the frontend `VITE_API_BASE_URL=http://localhost:5000/api/v1`.

On first boot, if both `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` are configured, a platform admin is created only when no admin exists. Never commit the real values.

## Security model
- Short-lived signed access JWT returned in JSON and held by the frontend in memory.
- Refresh JWT stored only in an HttpOnly cookie; refresh token hashes are persisted and rotated.
- Passwords use bcrypt; password reset tokens are one-time and stored hashed.
- Registration permits student/examiner only (examiner registration is configurable); admin cannot be self-assigned.
- Role middleware protects admin, examiner, and student operations. Examiner access is additionally ownership-scoped.
- Rate limits, Helmet, CORS allow-list, payload validation, audit events and safe error responses are enabled.
- Hidden coding test cases are excluded from candidate-facing APIs.

## Main API
All routes are under `/api/v1`.
- Auth: `POST /auth/register|login|logout|refresh|forgot-password|reset-password`, `GET /auth/me`
- Exams: `GET|POST /exams`, `GET|PUT /exams/:id`, `POST /exams/:id/publish|assign|attempts`
- Questions: `GET|POST /questions`, `GET|PUT /questions/:id`, `POST /questions/import`, test-case GET/PUT
- Attempts: `GET /attempts/:id`, answer PUT, submit POST, event POST/GET
- Coding: `POST /code/run|submit`, `GET /submissions/:id[/results]`
- Users: list/get/update/status/import (admin)
- Notifications, analytics, monitoring and admin settings/audit endpoints are included.

## Code execution
The API intentionally does not execute untrusted source code locally. Configure `JUDGE0_URL` and `JUDGE0_API_KEY` for a trusted isolated Judge0-compatible service. Without those values, code execution returns HTTP 503. Production deployment should use isolated workers, network restrictions, CPU/memory/time limits, queueing, and provider-side authentication.

## Notes
- Email delivery is not configured by default. Forgot-password always returns a generic success response to prevent account enumeration; set up an email provider before production use.
- Add institution/group management, MFA provider, production mail adapter, object storage, and WebSocket/SSE monitoring integration as needed by your deployment.
