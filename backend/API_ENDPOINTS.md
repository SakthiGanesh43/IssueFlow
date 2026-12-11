# IssueFlow API Endpoints

Base URL: `/api/v1`

All endpoints (except `/api/v1/health` and `/api/v1/auth/login`) require a valid JWT in the `Authorization: Bearer <token>` header.

---

## Health

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Public | Returns service health status (`{ success: true, status: 'ok', service: 'issueflow-api' }`). |

---

## Authentication (`/api/v1/auth`)

Rate-limited (100 requests per 15 minutes).

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/login` | Public | Authenticates a user with `email` and `password`, returning a JWT `token` and serialized `user`. |
| `GET` | `/api/v1/auth/me` | Authenticated | Returns the currently authenticated user's profile. |
| `PATCH` | `/api/v1/auth/me` | Authenticated | Updates the currently authenticated user's own profile fields. |

---

## Users (`/api/v1/users`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/users` | Authenticated | Lists users. Admins see all users (including inactive); non-admins see only active users. |
| `POST` | `/api/v1/users` | Admin only | Creates a new user account with `name`, `email`, `password`, `role`, and optional profile fields. |
| `PATCH` | `/api/v1/users/:id` | Admin only | Updates a user's details, `role`, or `isActive` status (cannot deactivate your own Admin account). |

---

## Projects (`/api/v1/projects`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/projects` | Authenticated | Lists projects. Admins see all projects; other users see only projects they are members of. |
| `POST` | `/api/v1/projects` | Admin only | Creates a new project (`name`, `key`, `description`, `status`) and assigns a `managerId` as the Project Manager. |
| `GET` | `/api/v1/projects/:id` | Project Member or Admin | Fetches a single project's details and its member list. |
| `PATCH` | `/api/v1/projects/:id` | Admin, Owner PM, or Project Lead | Updates project `name`, `description`, or `status`. |
| `POST` | `/api/v1/projects/:id/members` | Admin, Owner PM, or Project Lead | Adds a user to the project with a `projectRole` (assigning `Project Manager` requires Admin or Project Manager). |
| `PATCH` | `/api/v1/projects/:id/members/:userId` | Admin, Owner PM, or Project Lead | Updates a project member's `projectRole`. |
| `DELETE` | `/api/v1/projects/:id/members/:userId` | Admin, Owner PM, or Project Lead | Removes a member from the project (cannot remove the last remaining member). |

---

## Issues (`/api/v1/issues`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/issues` | Authenticated | Lists issues the user has access to, with optional query filters: `projectId`, `status`, `priority`, `type`, `assigneeId` (or `'Unassigned'`), and `search` (matches `title` or `issueKey`). |
| `POST` | `/api/v1/issues` | Project Member or Admin | Creates a new issue (auto-generates `issueKey`, attaches `labels`, records `CREATED` activity log, and notifies the assignee if applicable). |
| `GET` | `/api/v1/issues/:id` | Project Member or Admin | Fetches a single issue along with its `comments` and `activityLogs`. |
| `PATCH` | `/api/v1/issues/:id` | Project Member or Admin | Updates an issue, records activity logs, and notifies on reassignment. Developers cannot change `priority`, `severity`, `assigneeId`, or `dueDate`, can only update `status` on issues assigned to them, and can only edit `title`/`description` on issues they reported. |
| `DELETE` | `/api/v1/issues/:id` | Admin, PM, or Project Lead | Deletes an issue. |
| `POST` | `/api/v1/issues/:id/comments` | Project Member or Admin | Adds a comment to an issue, records a `COMMENTED` activity log, and notifies the issue assignee if different from the commenter. |

---

## Reports (`/api/v1/reports`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/reports/summary` | Authenticated | Returns issue summary counts (`totalIssues`, `openCount`, `resolvedCount`, `criticalOpenCount`) and the 15 most recent `recentActivity` logs, optionally filtered by `projectId` (scoped to accessible projects for non-admins). |

---

## Notifications (`/api/v1/notifications`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/notifications` | Authenticated | Lists the current user's 50 most recent notifications. |
| `PATCH` | `/api/v1/notifications/read-all` | Authenticated | Marks all unread notifications for the current user as read. |
| `PATCH` | `/api/v1/notifications/:id/read` | Authenticated (Owner) | Marks a specific notification belonging to the current user as read. |
