# REST API reference

Base: `/api/v1`. JSON routes return `{ success, data }` or `{ success, message }`.

## Authentication
- `POST /auth/register` — `{name,email,password,role}`; only student/examiner; admin is never self-assignable.
- `POST /auth/login` — `{email,password,rememberMe?}`; returns an access token and sets HttpOnly refresh cookie.
- `POST /auth/refresh` rotates the refresh token cookie and returns a fresh access token.
- `POST /auth/logout` (Bearer token), `GET /auth/me`.
- `POST /auth/forgot-password` — `{email}`; generic response avoids account enumeration.
- `POST /auth/reset-password` — `{token,password}`.

## Exams and questions
- `GET /exams?page=1&limit=20`; `POST /exams`; `GET|PUT /exams/:id`.
- `POST /exams/:id/publish`; `POST /exams/:id/assign` with `{candidateIds:[]}`.
- `POST /exams/:id/attempts` creates the server-timed attempt.
- `GET /exams/:id/monitoring`; `GET /exams/:id/grading-queue`.
- `GET|POST /questions`; `GET|PUT /questions/:id`; `POST /questions/import` with `{questions:[]}`.
- `GET|PUT /questions/:id/test-cases`; test-case payload is `{testCases:[{input,expectedOutput,weight,visibility:'public'|'hidden'}]}`.

## Attempts and grading
- `GET /attempts/:id`; `PUT /attempts/:id/answers/:questionId` with `{response,version?}`.
- `POST /attempts/:id/submit` (optional `Idempotency-Key`).
- `POST /attempts/:id/events` with `{eventType,payload?}`; `GET /attempts/:id/events`.
- `PUT /attempts/:id/grade` examiner/admin with `{questionId,marks,feedback?}`.

## Coding
- `POST /code/run` with `{language,sourceCode|code,stdin|input,attemptId?,questionId?}`.
- `POST /code/submit` with `{language,sourceCode|code,attemptId,questionId}`; optional `Idempotency-Key`.
- `GET /submissions/:id`; `GET /submissions/:id/results`.
- Code execution requires a configured Judge0-compatible service. The API never executes user code inside the Express process. Hidden test data is never sent to candidates.

## Admin
- Users: `GET /users`, `GET /users/:id`, `PUT /users/:id`, `PATCH /users/:id/status`, `POST /users/import`.
- Institutions: `GET|POST /admin/institutions`, `PATCH /admin/institutions/:id`.
- Groups: `GET|POST /admin/groups`, `PATCH /admin/groups/:id`, `POST /admin/groups/:id/members`, `DELETE /admin/groups/:id/members/:userId`.
- Settings and audit: `GET|PUT /admin/settings`, `GET /admin/audit-logs`, `GET /admin/health`, `PUT /admin/languages`.
- Analytics: `GET /analytics/student|admin`, `GET /analytics/exams/:id`, `GET /analytics/exams/:id/export?format=csv`.
- Notifications: `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all`.

Exam start/end times, attempt limits, authorization, and answer keys are enforced server-side. Event monitoring is a supporting signal, not proof of misconduct.
