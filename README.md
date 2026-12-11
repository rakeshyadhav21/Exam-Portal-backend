# Exam Portal Backend

Versioned REST API for the Exam Portal / CodeArena frontend. Built with Node.js, Express, MongoDB and Mongoose.

## Requirements
- Node.js 20 or newer
- MongoDB Atlas or MongoDB 6+
- Optional SMTP account for password reset email
- Optional Judge0-compatible isolated code execution service

## Local setup
1. Clone this repository.
2. Copy `.env.example` to `.env`.
3. Set your MongoDB Atlas URI, two different random JWT secrets (each at least 32 characters), and `FRONTEND_URL`.
4. Run `npm install`.
5. Run `npm run dev`. The API listens on `http://localhost:5000`; API routes use `/api/v1`.
6. In the frontend, set `VITE_API_BASE_URL=http://localhost:5000/api/v1`.

Never commit `.env`. The repository ignores real environment files; only the placeholder `.env.example` is tracked.

For separate deployed frontend/backend sites, configure `FRONTEND_URL` to the exact frontend origin. Cross-site refresh cookies require `COOKIE_SAME_SITE=none` and `COOKIE_SECURE=true` over HTTPS. Do not use wildcard CORS with credentials.

## First administrator
Set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` only in the deployment environment. On startup, the API creates an admin only if the database has no admin account. Remove the bootstrap password from the environment after account creation. Never commit real secrets.

## Implemented modules
- **Authentication:** bcrypt password hashing, short-lived access JWTs, HttpOnly refresh cookie, hashed refresh-token storage, rotation and reuse detection, logout/session revocation, one-time password reset tokens and authentication rate limiting.
- **Password recovery:** optional SMTP email delivery via Nodemailer; generic forgot-password responses prevent account enumeration.
- **Authorization:** student / examiner / admin route guards, examiner ownership checks, candidate-only attempt ownership and admin-only user/institution/group/settings/audit operations. Public registration never accepts admin role.
- **Exams:** draft/publish lifecycle, schedules, candidate assignment, institution/group scoping, attempt limits, server-side start/end checks and manual/immediate/scheduled result release.
- **Questions:** MCQ, multiple-answer, coding and descriptive question records, question import, test case management, separate answer keys and hidden test cases.
- **Attempts:** answer persistence with version checks, submission, MCQ scoring, server-side deadline worker, monitoring event capture and descriptive-answer grading.
- **Coding:** Run and Submit endpoints with a Judge0 adapter, language mapping, source/time/memory limits, submission persistence, idempotency support and hidden-case result redaction.
- **Administration:** user management/import/status, institutions, groups/members, platform/language settings, audit log query and health endpoint.
- **Reporting:** student, exam and admin analytics, CSV result export and user notifications for exam assignment/result release.

## Code execution provider
Untrusted source code is **never** executed by the Express server. Configure `JUDGE0_URL` and `JUDGE0_API_KEY` for a trusted Judge0-compatible service. The API returns `503 JUDGE_NOT_CONFIGURED` until both are configured. Deploy the judge in an isolated environment with strict network egress rules, containers, quotas, worker queueing and provider-side authentication. The adapter supports C, C++, Java, Python, JavaScript and Go language IDs.

## SMTP configuration
Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL` and optionally `PASSWORD_RESET_URL`. These SMTP credentials are secrets and must never be committed. Without SMTP, the route still returns a generic success response; in development only, the reset URL is written to the server console. Configure SMTP before offering password recovery in production.

## Frontend integration still required
The backend API contracts are created, but several frontend screens still render demo/local state and need their callbacks connected: coding workspace must send `attemptId` and `questionId` on submission; question/test-case forms, candidate assignment, manual grading, live monitoring, user/institution/group management, profile, platform/language settings and audit logs must call their corresponding services. Monitoring uses REST polling; WebSocket/SSE delivery is not included. Check the frontend's attempt route and exam-room components before integration; they currently contain a stale initial-answer reference and should be corrected.

## Commands
- `npm run dev` — development server
- `npm start` — production server
- `npm test` — Node built-in unit tests
- `npm run check` — syntax-check all JavaScript files

GitHub Actions runs tests and syntax checks on pushes and pull requests to `main`.
