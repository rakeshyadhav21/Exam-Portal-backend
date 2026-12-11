# Exam Portal Backend

Versioned REST API for the Exam Portal / CodeArena frontend. Built with Node.js, Express, MongoDB and Mongoose.

## Requirements
- Node.js 20 or newer
- MongoDB 6 or newer
- Optional Judge0-compatible isolated code execution service

## Local setup
1. Clone this repository.
2. Copy `.env.example` to `.env`.
3. Set `MONGODB_URI`, two different random JWT secrets (each at least 32 characters), and `FRONTEND_URL`.
4. Run `npm install`.
5. Run `npm run dev`. The API listens on `http://localhost:5000`; API routes use `/api/v1`.
6. In the frontend, set `VITE_API_BASE_URL=http://localhost:5000/api/v1`.

For separate deployed frontend/backend sites, configure `FRONTEND_URL` to the exact frontend origin. Cross-site refresh cookies require `COOKIE_SAME_SITE=none` and `COOKIE_SECURE=true` over HTTPS. Do not use wildcard CORS with credentials.

## First administrator
Set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` only in the deployment environment. On startup, the API creates an admin only if the database has no admin account. Remove the bootstrap password from the environment after account creation. Never commit real secrets.

## Implemented modules
- **Authentication:** bcrypt password hashing, short-lived access JWTs, HttpOnly refresh cookie, hashed refresh-token storage, rotation and reuse detection, logout/session revocation, one-time password reset token storage, authentication rate limiting.
- **Authorization:** student / examiner / admin route guards, examiner ownership checks, candidate-only attempt ownership, admin-only user, institution, group, settings and audit operations. Public registration never accepts admin role.
- **Exams:** draft/publish lifecycle, schedules, candidate assignment, institution/group scoping, attempt limits, server-side attempt start/end times, manual/immediate/scheduled results release.
- **Questions:** MCQ, multiple-answer, coding and descriptive question records, question import, test case management, separate correct answers and hidden test cases.
- **Attempts:** answer persistence with version checks, submit endpoint, automatic MCQ scoring, attempt deadline worker, monitoring event capture and descriptive-answer grading queue.
- **Coding:** Run and Submit endpoints with a Judge0 adapter, per-language execution mapping, source size/time/memory bounds, submission persistence, idempotency key support and hidden-case result redaction.
- **Administration:** user management/import/status, institutions, groups and membership, platform/language settings, audit log query and health endpoint.
- **Reporting:** student, exam and admin analytics, CSV result export and notifications read state.

## Code execution provider
Untrusted source code is **never** executed by the Express server. Configure `JUDGE0_URL` and `JUDGE0_API_KEY` for a trusted Judge0-compatible service. The API returns `503 JUDGE_NOT_CONFIGURED` until both are configured. Deploy the judge in an isolated environment with strict network egress rules, containers, quotas, worker queueing and provider-side auth. The included adapter supports C, C++, Java, Python, JavaScript and Go language IDs.

## Password reset and email
The forgot-password route deliberately returns a generic response to prevent account enumeration. A transactional email provider is not included: in development, the reset token is printed to the server log; in production, connect an email adapter before enabling password recovery for real users.

## Frontend integration still required
The backend API contracts are created, but several frontend pages currently render demo/local state and need their callbacks wired to the corresponding services: coding workspace must send `attemptId` and `questionId` on submit; question/test-case forms, candidate assignment, manual grading, live monitoring, user/institution/group management, platform/language settings and audit logs should call the APIs. Real-time monitoring currently uses REST polling; WebSocket/SSE delivery is not included.

## Commands
- `npm run dev` — development server
- `npm start` — production server
- `npm test` — Node built-in unit tests
- `npm run check` — syntax-check all JavaScript files

A GitHub Actions workflow runs tests and syntax checks on pushes and pull requests to `main`.
