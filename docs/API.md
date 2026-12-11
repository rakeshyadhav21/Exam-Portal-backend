# REST API reference

Base URL: `/api/v1`. Most routes require `Authorization: Bearer <accessToken>`; JSON responses use `{ success, data }`.

## Authentication
- `POST /auth/register` — `{name,email,password,role}`; role is student or examiner only.
- `POST /auth/login` — `{email,password,rememberMe?}`; returns access token and sets HttpOnly refresh cookie.
- `POST /auth/refresh` rotates the refresh cookie; `POST /auth/logout` revokes sessions.
- `GET /auth/me`; `PATCH /auth/me` updates name, phone, avatar and theme/timezone preferences.
- `POST /auth/forgot-password` — generic response whether or not an account exists; SMTP is optional.
- `POST /auth/reset-password` — `{token,password}`.

## Exams and questions
- `GET /exams?page=1&limit=20`; `POST /exams`; `GET|PUT /exams/:id`.
- `POST /exams/:id/publish`; `POST /exams/:id/assign` with `{candidateIds:[]}`.
- `POST /exams/:id/attempts` creates a server-timed attempt.
- `GET /exams/:id/monitoring`; `GET /exams/:id/grading-queue`; `POST /exams/:id/release-results`.
- `GET|POST /questions`; `GET|PUT /questions/:id`; `POST /questions/import` with `{questions:[]}`.
- `GET|PUT /questions/:id/test-cases`; payload `{testCases:[{input,expectedOutput,weight,visibility:'public'|'hidden'}]}`.

## Attempts, grading and monitoring
- `GET /attempts/:id`; `GET /attempts/:id/results`.
- `PUT /attempts/:id/answers/:questionId` with `{response,version?}`.
- `POST /attempts/:id/submit` (optional `Idempotency-Key`).
- `POST /attempts/:id/events` with `{eventType,payload?}`; `GET /attempts/:id/events`.
- `PUT /attempts/:id/grade` (examiner/admin) with `{questionId,marks,feedback?}`.

## Coding
- `POST /code/run` with `{language,sourceCode|code,stdin|input,attemptId?,questionId?}`.
- `POST /code/submit` with `{language,sourceCode|code,attemptId,questionId}`; optional `Idempotency-Key`.
- `GET /submissions/:id`; `GET /submissions/:id/results`.
- Requires configured Judge0. The Express API never executes untrusted code itself. Hidden test-case inputs and expected outputs are never returned to candidates.

## Administration
- Users: `GET /users`, `POST /users`, `GET /users/:id`, `PUT /users/:id`, `PATCH /users/:id/status`, `POST /users/import`.
- Institutions: `GET|POST /admin/institutions`, `PATCH /admin/institutions/:id`.
- Groups: `GET|POST /admin/groups`, `PATCH /admin/groups/:id`, `POST /admin/groups/:id/members`, `DELETE /admin/groups/:id/members/:userId`.
- Settings/audit: `GET|PUT /admin/settings`, `GET /admin/audit-logs`, `GET /admin/health`, `PUT /admin/languages`.
- Analytics: `GET /analytics/student|admin`, `GET /analytics/exams/:id`, `GET /analytics/exams/:id/export?format=csv`.
- Notifications: `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all`.

## Result visibility
- `immediate`: result visible when the attempt is submitted.
- `scheduled`: result visible after the configured exam end time.
- `manual`: results remain hidden until examiner/admin calls `POST /exams/:id/release-results`.

Server time enforces exam start/end and attempt deadlines. Monitoring signals support review but do not independently prove misconduct.
