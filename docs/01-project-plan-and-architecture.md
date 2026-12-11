# IssueFlow — Project Plan & Technical Architecture

> **Tagline:** A smarter way to manage software issues and development workflows.

---

## 1. Product Overview and Problem Statement

### 1.1 Problem Statement
Software engineering teams frequently struggle with fragmented issue tracking: bug reports arrive with incomplete reproduction details, triage priorities are inconsistent, developers lose context switching between boards and analytics, and overly complex enterprise tools slow down day-to-day execution.

### 1.2 Product Overview
**IssueFlow** is a modern, SaaS-grade software issue and workflow management platform designed for engineering teams to report, assign, track, discuss, and resolve bugs and development tasks. It combines:
- Role-based project and issue governance (Admin, Project Manager, Developer)
- Fast issue triage with structured metadata (type, status, priority, severity, labels, due dates)
- Visual Kanban workflow management alongside rich list filtering
- Real-time-style activity timelines, threaded comments, notifications, and actionable analytics
- Planned Phase 2 AI assistance (via backend Groq API) for bug analysis, reproduction-step generation, and resolution suggestions—with mandatory human-in-the-loop review.

---

## 2. Objectives and Scope

### 2.1 Phased Delivery Scope
| Phase | Scope | Status |
| :--- | :--- | :--- |
| **Phase 0** | Interactive UI/UX Frontend Prototype (React, Vite, Tailwind CSS, realistic mock data, client-side state only) | **Current Phase** |
| **Task 1** | Full-Stack Application without AI (Node.js/Express REST APIs, PostgreSQL + Prisma ORM, JWT + bcrypt auth, RBAC, full CRUD & analytics) | Pending Phase 0 Approval |
| **Task 2** | AI Integration (Groq API on backend: bug description analysis, suggested title/description, priority/severity/category, repro steps, test cases, debugging suggestions, similar issues) | Pending Task 1 Approval |

### 2.2 Out of Scope (Current & Near-Term)
- Native mobile applications (responsive web only)
- Third-party VCS webhooks (GitHub/GitLab sync) in Task 1 (listed as future enhancement)
- Real-time WebSocket push (polling or optimistic UI in Task 1; WebSockets as future enhancement)
- Autonomous AI mutations (AI will never silently change issue status or assignees)

---

## 3. Functional and Non-Functional Requirements

### 3.1 Functional Requirements
- **FR-1 Authentication & Profile:** Sign in with email/password, view/update profile, change password (Task 1), role-aware session state.
- **FR-2 Dashboard & Overview:** Executive summary KPIs, issue distribution charts, recent activity feed, and assigned/overdue issue highlights.
- **FR-3 Projects & Membership:** List, search, create, edit projects; assign Project Managers and Developers to projects; view project-scoped metrics.
- **FR-4 Issue Management:** Create, view, edit, filter, search, and assign issues with Type (`Bug`, `Feature`, `Improvement`, `Task`), Status (`Open`, `In Progress`, `In Review`, `Resolved`, `Closed`), Priority (`Critical`, `High`, `Medium`, `Low`), Severity (`Blocker`, `Major`, `Minor`, `Trivial`), Labels, Reporter, Assignee, Due Date.
- **FR-5 Kanban Board:** Visual columns per status with interactive status transitions (drag-and-drop and quick-move controls), project/assignee/priority filters, and quick issue inspection.
- **FR-6 Comments & Activity History:** Threaded/chronological comments on issues and immutable audit log of field changes (status, assignee, priority, etc.).
- **FR-7 Reports & Analytics:** Breakdown by status, priority, type, project velocity/resolution trends, and team workload.
- **FR-8 Notifications:** In-app notification center for assignments, mentions, status updates, and due-date alerts with mark-as-read controls.
- **FR-9 Settings:** Workspace preferences, notification preferences, appearance/density preferences, and admin user management (role assignment).

### 3.2 Non-Functional Requirements
- **NFR-1 Security:** Passwords hashed with `bcrypt` (cost >= 10), stateless JWT access tokens, server-side Zod validation, strict backend RBAC enforcement, parameterized queries via Prisma, no secrets in frontend code.
- **NFR-2 Performance:** Vite code splitting, paginated API responses, indexed PostgreSQL foreign keys and filter columns, sub-200ms UI interactions.
- **NFR-3 Usability & Accessibility:** WCAG AA color contrast, keyboard-navigable modals/drawers/menus, responsive layout across desktop (>=1280px), tablet (768px–1279px), and mobile (<768px).
- **NFR-4 Maintainability:** Modular feature/component architecture, clear separation of API/services/controllers/validators, normalized relational schema.

---

## 4. Roles and Permissions Matrix

> **Rule:** Permissions must be enforced on the backend in Express middleware (Task 1). Hiding a UI control in React is a UX convenience, never an authorization boundary.

| Capability | Admin | Project Manager | Developer |
| :--- | :---: | :---: | :---: |
| Manage all users & global roles | Yes | No | No |
| Access all projects | Yes | Assigned only | Assigned only |
| Create / edit / archive projects | Yes | Yes (own/assigned) | No |
| Manage project members | Yes | Yes (own/assigned) | No |
| Create issues | Yes | Yes | Yes (in assigned projects) |
| Edit any issue field (priority, assignee, due date) | Yes | Yes | Own/assigned limited* |
| Update issue status | Yes | Yes | Yes (assigned issues) |
| Delete issues / projects | Yes | Project Manager (issues in own projects) | No |
| Add comments | Yes | Yes | Yes |
| View overall / cross-project analytics | Yes | Project-scoped | Project-scoped |
| Trigger AI analysis (Task 2) | Yes | Yes | Yes |

*\*Developers can update status and add comments on assigned issues, and edit title/description on issues they reported, but cannot reassign issues or alter project-wide priorities unless permitted by project settings.*

---

## 5. Technology Stack and Rationale

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend Framework** | React + Vite (JavaScript) | Fast HMR, component-driven architecture, industry-standard ecosystem without TypeScript compilation overhead per project mandate. |
| **Styling** | Tailwind CSS | Utility-first consistency, rapid responsive design, strict adherence to IssueFlow design tokens. |
| **Routing** | React Router | Declarative client-side routing, nested layouts, protected route guards. |
| **HTTP Client** | Axios | Interceptors for JWT attachment, centralized error handling, request cancellation (Task 1). |
| **Icons** | Lucide React | Crisp, consistent stroke icons with small bundle footprint. |
| **Charts** | Recharts | Composable, responsive SVG charts for dashboard and reports. |
| **Backend Runtime** | Node.js + Express.js | Lightweight, non-blocking REST API layer matching JS full-stack mandate. |
| **Validation** | Zod | Schema-first request validation and structured error formatting; also ideal for validating Task 2 AI JSON outputs. |
| **Auth** | JWT + bcrypt | Industry-standard stateless authentication and secure password hashing. |
| **Database & ORM** | PostgreSQL + Prisma ORM | ACID-compliant relational integrity for normalized issues/projects/audit logs, with type-safe migrations and query building. |
| **AI (Task 2)** | Groq API (Backend-only) | High-speed LLM inference for triage and debugging assistance, strictly isolated behind Express endpoints. |

---

## 6. System Architecture

```mermaid
flowchart LR
    User["User Browser (React + Vite + Tailwind)"] -->|HTTPS / JSON + JWT| API["Express.js REST API"]
    API --> AuthMW["Auth & RBAC Middleware"]
    AuthMW --> Validation["Zod Schema Validators"]
    Validation --> Services["Domain Services"]
    Services --> Prisma["Prisma ORM"]
    Prisma --> PG[("PostgreSQL Database")]
    Services -.->|"Task 2 Only (Backend)"| Groq["Groq AI API"]
```

---

## 7. Frontend Architecture and Folder Structure

```text
frontend/
├── index.html
├── package.json
├── tailwind.config.js
├── vite.config.js
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    ├── context/               # AppStateContext (mock store in Phase 0; Auth/UI state in Task 1)
    ├── data/                  # Realistic mock datasets (Phase 0)
    │   └── mockData.js
    ├── components/
    │   ├── common/            # Badge, Avatar, Button, Modal, Drawer, EmptyState, Toast, ConfirmDialog
    │   ├── layout/            # AppShell, Sidebar, Topbar, Breadcrumbs
    │   ├── projects/          # ProjectCard, CreateProjectModal
    │   ├── issues/            # IssueTable, CreateIssueModal, IssueDetailDrawer, KanbanBoard
    │   └── reports/           # AnalyticsCharts
    ├── pages/
    │   ├── LoginPage.jsx
    │   ├── DashboardPage.jsx
    │   ├── ProjectsPage.jsx
    │   ├── ProjectDetailPage.jsx
    │   ├── ProjectMembersPage.jsx
    │   ├── IssuesPage.jsx
    │   ├── KanbanPage.jsx
    │   ├── ReportsPage.jsx
    │   ├── NotificationsPage.jsx
    │   ├── ProfilePage.jsx
    │   └── SettingsPage.jsx
    └── utils/                 # Formatters, status/priority style maps, validation helpers
```

---

## 8. Backend Architecture and Folder Structure (Planned for Task 1)

```text
backend/
├── package.json
├── .env.example
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.js
└── src/
    ├── app.js                 # Express app setup, CORS, helmet, rate-limit, routes
    ├── server.js              # Entry point
    ├── config/                # env, logger, constants
    ├── middleware/            # authenticateJWT, authorizeRole, projectAccess, errorHandler, validateRequest
    ├── validators/            # Zod schemas (auth, project, issue, comment, user)
    ├── controllers/           # Thin HTTP handlers
    ├── services/              # Business logic & Prisma transactions (including activity logging)
    ├── routes/                # Express routers (/api/v1/...)
    └── ai/                    # Task 2 only: Groq client, prompt templates, Zod output parsers
```

---

## 9. Database Design and Field-Level Definitions

### 9.1 `users`
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, Default `uuid()` | Unique user identifier |
| `name` | `VARCHAR(120)` | NOT NULL | Display name |
| `email` | `VARCHAR(255)` | UNIQUE, NOT NULL | Login identifier |
| `password_hash` | `VARCHAR(255)` | NOT NULL | bcrypt hash |
| `role` | `ENUM('ADMIN','PROJECT_MANAGER','DEVELOPER')` | NOT NULL, Default `'DEVELOPER'` | Global RBAC role |
| `job_title` | `VARCHAR(100)` | NULL | e.g., Senior Backend Engineer |
| `avatar_color` | `VARCHAR(20)` | NULL | Fallback avatar accent |
| `is_active` | `BOOLEAN` | NOT NULL, Default `true` | Soft deactivation |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, Default `now()` | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | Auto-updated |

### 9.2 `projects`
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | |
| `key` | `VARCHAR(10)` | UNIQUE, NOT NULL | Short prefix e.g. `CORE`, `PAY` |
| `name` | `VARCHAR(150)` | NOT NULL | Project name |
| `description` | `TEXT` | NULL | Scope summary |
| `status` | `ENUM('ACTIVE','ON_HOLD','ARCHIVED')` | NOT NULL, Default `'ACTIVE'` | |
| `owner_id` | `UUID` | FK -> `users.id`, NOT NULL | Creator / lead |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | |

### 9.3 `project_members`
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | |
| `project_id` | `UUID` | FK -> `projects.id` ON DELETE CASCADE | |
| `user_id` | `UUID` | FK -> `users.id` ON DELETE CASCADE | |
| `project_role` | `ENUM('LEAD','MEMBER')` | NOT NULL, Default `'MEMBER'` | Scoped project role |
| `joined_at` | `TIMESTAMPTZ` | NOT NULL, Default `now()` | |
| *Unique* | | `UNIQUE(project_id, user_id)` | Prevents duplicate membership |

### 9.4 `issues`
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | |
| `issue_key` | `VARCHAR(20)` | UNIQUE, NOT NULL | e.g. `CORE-104` |
| `project_id` | `UUID` | FK -> `projects.id` ON DELETE CASCADE | |
| `title` | `VARCHAR(255)` | NOT NULL | Concise summary |
| `description` | `TEXT` | NOT NULL | Detailed context / steps |
| `type` | `ENUM('BUG','FEATURE','IMPROVEMENT','TASK')` | NOT NULL | |
| `status` | `ENUM('OPEN','IN_PROGRESS','IN_REVIEW','RESOLVED','CLOSED')` | NOT NULL, Default `'OPEN'` | |
| `priority` | `ENUM('CRITICAL','HIGH','MEDIUM','LOW')` | NOT NULL, Default `'MEDIUM'` | |
| `severity` | `ENUM('BLOCKER','MAJOR','MINOR','TRIVIAL')` | NOT NULL, Default `'MINOR'` | |
| `reporter_id` | `UUID` | FK -> `users.id`, NOT NULL | User who logged issue |
| `assignee_id` | `UUID` | FK -> `users.id`, NULL | Assigned developer |
| `due_date` | `DATE` | NULL | Target completion date |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | |

### 9.5 `labels` & `issue_labels`
- `labels`: `id (UUID PK)`, `name (VARCHAR(50) UNIQUE NOT NULL)`, `color (VARCHAR(20) NOT NULL)`
- `issue_labels`: `issue_id (UUID FK -> issues.id ON DELETE CASCADE)`, `label_id (UUID FK -> labels.id ON DELETE CASCADE)`, `PK(issue_id, label_id)`

### 9.6 `comments`
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | |
| `issue_id` | `UUID` | FK -> `issues.id` ON DELETE CASCADE | |
| `author_id` | `UUID` | FK -> `users.id`, NOT NULL | |
| `body` | `TEXT` | NOT NULL | Comment content |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | |

### 9.7 `activity_logs`
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | |
| `issue_id` | `UUID` | FK -> `issues.id` ON DELETE CASCADE | |
| `actor_id` | `UUID` | FK -> `users.id`, NOT NULL | |
| `action` | `VARCHAR(60)` | NOT NULL | e.g., `STATUS_CHANGED`, `ASSIGNED`, `CREATED` |
| `field_name` | `VARCHAR(60)` | NULL | |
| `old_value` | `VARCHAR(255)` | NULL | |
| `new_value` | `VARCHAR(255)` | NULL | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | |

### 9.8 `notifications`
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | |
| `user_id` | `UUID` | FK -> `users.id` ON DELETE CASCADE | Recipient |
| `issue_id` | `UUID` | FK -> `issues.id` ON DELETE SET NULL, NULL | Related issue |
| `type` | `ENUM('ASSIGNED','MENTION','STATUS_CHANGE','COMMENT','DUE_SOON')` | NOT NULL | |
| `title` | `VARCHAR(160)` | NOT NULL | |
| `message` | `TEXT` | NOT NULL | |
| `is_read` | `BOOLEAN` | NOT NULL, Default `false` | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | |

---

## 10. Keys, Constraints, Indexes, and Relationships

- **Primary Keys:** UUIDv4 across all entities.
- **Foreign Keys & Cascading:** Deleting a project cascades to `project_members`, `issues`, `comments`, `activity_logs`, and `issue_labels`. Deleting an issue cascades to its `comments`, `activity_logs`, and `issue_labels`, and sets `notifications.issue_id` to `NULL`.
- **Indexes:**
  - `issues(project_id, status)` — fast Kanban and project-filtered queries
  - `issues(assignee_id, status)` — "My Assigned Issues" dashboard queries
  - `issues(priority, created_at)` — triage sorting
  - `comments(issue_id, created_at)` — chronological thread loading
  - `activity_logs(issue_id, created_at)` — audit timeline loading
  - `notifications(user_id, is_read, created_at)` — unread badge & inbox queries

---

## 11. Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : owns
    USERS ||--o{ PROJECT_MEMBERS : belongs_to
    PROJECTS ||--o{ PROJECT_MEMBERS : has
    PROJECTS ||--o{ ISSUES : contains
    USERS ||--o{ ISSUES : reports
    USERS ||--o{ ISSUES : assigned_to
    ISSUES ||--o{ ISSUE_LABELS : tagged_with
    LABELS ||--o{ ISSUE_LABELS : applied_to
    ISSUES ||--o{ COMMENTS : has
    USERS ||--o{ COMMENTS : writes
    ISSUES ||--o{ ACTIVITY_LOGS : records
    USERS ||--o{ ACTIVITY_LOGS : triggers
    USERS ||--o{ NOTIFICATIONS : receives
    ISSUES ||--o{ NOTIFICATIONS : references
```

---

## 12. API Endpoint Catalogue (Planned for Task 1)

Base path: `/api/v1`

| Method | Endpoint | Purpose | Auth | Required Role |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/auth/login` | Authenticate & issue JWT | Public | Any |
| `GET` | `/auth/me` | Get current user profile | JWT | Any authenticated |
| `PATCH` | `/auth/me` | Update own profile | JWT | Any authenticated |
| `GET` | `/users` | List users (admin/assignment) | JWT | Admin, PM |
| `POST` | `/users` | Create user account | JWT | Admin |
| `PATCH` | `/users/:id/role` | Update user role / active status | JWT | Admin |
| `GET` | `/projects` | List accessible projects | JWT | Any (scoped) |
| `POST` | `/projects` | Create a new project | JWT | Admin, PM |
| `GET` | `/projects/:id` | Get project details & stats | JWT | Member / Admin |
| `PATCH` | `/projects/:id` | Update project metadata | JWT | Admin, Project Lead |
| `POST` | `/projects/:id/members` | Add member to project | JWT | Admin, Project Lead |
| `DELETE` | `/projects/:id/members/:userId` | Remove member from project | JWT | Admin, Project Lead |
| `GET` | `/issues` | List/filter/paginate issues | JWT | Any (scoped) |
| `POST` | `/issues` | Create issue | JWT | Member / PM / Admin |
| `GET` | `/issues/:id` | Get full issue details, comments, logs | JWT | Member / Admin |
| `PATCH` | `/issues/:id` | Update issue fields/status | JWT | RBAC scoped |
| `DELETE` | `/issues/:id` | Delete issue | JWT | Admin, PM (own project) |
| `POST` | `/issues/:id/comments` | Add comment to issue | JWT | Member / Admin |
| `GET` | `/reports/summary` | Dashboard & analytics aggregates | JWT | Any (scoped) |
| `GET` | `/notifications` | List user notifications | JWT | Any authenticated |
| `PATCH` | `/notifications/:id/read` | Mark notification as read | JWT | Owner |
| `PATCH` | `/notifications/read-all` | Mark all notifications read | JWT | Owner |

---

## 13. Endpoint Request & Response Examples

### `POST /api/v1/auth/login`
- **Body:** `{ "email": "maya@issueflow.dev", "password": "Password123!" }`
- **200 OK:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": { "id": "u-1", "name": "Maya Lin", "email": "maya@issueflow.dev", "role": "ADMIN" }
  }
}
```

### `POST /api/v1/issues`
- **Body:**
```json
{
  "projectId": "proj-1",
  "title": "Webhook retry queue stalls on 502 responses",
  "description": "Steps to reproduce...",
  "type": "BUG",
  "priority": "HIGH",
  "severity": "MAJOR",
  "assigneeId": "u-3",
  "labelIds": ["lbl-backend", "lbl-reliability"],
  "dueDate": "2026-12-20"
}
```
- **201 Created:** Returns created `issue` with generated `issueKey` (e.g. `CORE-109`) and initial `CREATED` activity log.

### `PATCH /api/v1/issues/:id`
- **Body:** `{ "status": "IN_REVIEW" }`
- **200 OK:** Returns updated issue and appends `STATUS_CHANGED` entry to `activity_logs`.

---

## 14. Authentication and Authorization Flow

1. Client submits credentials to `POST /api/v1/auth/login`.
2. Express verifies email and compares password against `password_hash` via `bcrypt.compare`.
3. Server signs a short-lived JWT containing `{ sub: userId, role }` and returns it.
4. Client attaches `Authorization: Bearer <token>` via Axios request interceptor.
5. `authenticateJWT` middleware verifies signature & expiration and loads active user.
6. `authorizeRole(...roles)` checks global role; `authorizeProjectAccess` verifies `project_members` membership (unless `ADMIN`).

---

## 15. Validation and Error-Handling Strategy

- **Validation:** Every `POST`/`PATCH` route runs a Zod schema middleware (`validateRequest(schema)`), rejecting unknown/malformed fields with HTTP `400` and field-level error arrays.
- **Centralized Error Handler:** Express global error middleware maps `ZodError` (400), `AuthError` (401), `ForbiddenError` (403), `NotFoundError` (404), Prisma unique violations (`P2002` -> 409), and unexpected errors (500) to a uniform JSON envelope:
```json
{
  "success": false,
  "error": { "code": "VALIDATION_ERROR", "message": "Invalid input", "details": [] }
}
```

---

## 16. Security Considerations

- Passwords hashed with `bcrypt` (salt rounds >= 10); `password_hash` never serialized in API responses.
- Helmet HTTP security headers, strict CORS allowlist, and rate limiting on `/auth/login` and `/ai/*`.
- Parameterized SQL via Prisma ORM to prevent SQL injection.
- Server-side RBAC checks on every project/issue mutation.
- Groq API key stored only in backend `.env`, never exposed to Vite (`VITE_*`).

---

## 17. Main Application Workflows

1. **Issue Triage Flow:** Reporter creates issue (`Open`) -> PM reviews, sets Priority/Severity, assigns Developer -> Status moves to `In Progress`.
2. **Resolution & Review Flow:** Developer moves issue to `In Review` via Kanban or Issue Drawer, posts implementation comment -> PM/Reviewer verifies -> Status moves to `Resolved` / `Closed`.
3. **Project Onboarding Flow:** Admin/PM creates project -> Adds team members -> Project appears in member dashboards and issue filters.

---

## 18. Task 1 Implementation Plan (Post-Phase 0 Approval)

1. Initialize `backend/` Node/Express project, Prisma schema, and PostgreSQL migrations.
2. Seed realistic users, projects, memberships, labels, issues, comments, and activity logs.
3. Implement Auth (`/auth/login`, `/auth/me`) + RBAC middleware.
4. Implement Projects, Members, Issues, Comments, Reports, and Notifications endpoints with Zod validation.
5. Replace Phase 0 mock context in `frontend/` with Axios API service layer and JWT session handling.
6. Write integration/unit tests and verify end-to-end flows.

---

## 19. Task 2 AI Architecture and Integration Plan (Post-Task 1 Approval)

- **Endpoint Namespace:** `/api/v1/ai/*` (backend-only Groq SDK/REST calls).
- **Capabilities:**
  1. Bug description analysis & clarity score
  2. Suggested issue title & structured description
  3. Suggested priority, severity, and type/category
  4. Reproduction-step generation
  5. Test-case generation
  6. Debugging & resolution suggestions
  7. Similar issue suggestions (keyword/metadata matching + LLM ranking over project issues)
- **Guardrails:**
  - All Groq responses requested in strict JSON mode and validated with Zod schemas before returning to the frontend.
  - Frontend presents AI suggestions in a reviewable diff/preview panel; user must explicitly click **Apply** or edit before saving.
  - AI never autonomously updates issue status or assigns developers.

---

## 20. Testing Strategy

- **Phase 0:** Vite production build check, manual route/modal/drawer/responsive verification, zero console errors.
- **Task 1:** Jest/Supertest API integration tests (auth, RBAC, issue transitions, Zod validation), React Testing Library for key forms/components.
- **Task 2:** Mocked Groq response tests for Zod schema validation and fallback handling on malformed AI outputs.

---

## 21. Deployment Architecture

- **Frontend:** Static Vite build served via CDN / Nginx / Vercel.
- **Backend:** Containerized Node.js/Express service behind reverse proxy (HTTPS).
- **Database:** Managed PostgreSQL instance with automated daily backups and Prisma migrations run during CI/CD release step.

---

## 22. Risks and Future Enhancements

- **Risks:** Scope creep into Task 1/2 prematurely; inconsistent RBAC if enforced only in UI; LLM latency or malformed JSON in Task 2.
- **Future Enhancements:** Real-time WebSockets, GitHub PR linking, saved custom filter views, CSV/PDF report exports, email digests.


---

## 9. Task 3 & Task 4 Architectural Extensions (Timeline, Files, Rich Text, Workspace Branding & Transitions)

### 9.1 Additive Database Extensions
- **`issues.start_date` (`DATE`, nullable):** Added via `20261210124000_add_issue_start_date` to support real issue start dates on the Project Timeline without fabricating durations from `createdAt`.
- **`attachments` table (`Attachment` model):** Added via `20261210145000_add_attachments` storing file metadata (`originalName`, `storedName`, `mimeType`, `sizeBytes`, `projectId`, `issueId`, `uploaderId`) in PostgreSQL while binary files are stored safely under `backend/uploads/` using UUID filenames.

### 9.2 Backend API Extensions
- `GET /api/v1/projects/:id/timeline` — Role-aware project timeline endpoint enforcing `getProjectWithAccess`, returning real project issues and capability flags.
- `/api/v1/files/*` (`files.routes.js`) — Authenticated, project-scoped file upload (`multer`, 10 MB limit, 5 files max, MIME/extension allowlist, path-traversal protection), listing, preview, download, and authorized deletion.
- `PATCH /api/v1/settings` — Simplified workspace preferences (`workspaceName`, `theme`, notification preferences), removing deprecated `defaultView` and `compactDensity` settings.

### 9.3 Shared Frontend Components & Utilities
- `RichTextEditor.jsx` + `RichTextContent.jsx` + `utils/richText.js` — Shared contentEditable rich text editor (bold, italic, underline, lists, safe links, `@` member mentions) and allowlist DOMParser sanitizer used across Comments, Issue Descriptions, and Project Descriptions.
- `ProjectTimelineTab.jsx` — Interactive Day/Week/Month Gantt timeline inside Project Details.
- `AttachmentsPanel.jsx` & `PendingFilesPicker.jsx` — Reusable project/issue attachment upload, preview, download, and delete UI with inline `InlineTransferBanner.jsx` upload animations (auto-dismissing after 2s on success, persistent on failure).
- `AuthTransitionOverlay.jsx` — Distinct IssueFlow-branded login and logout transition overlays respecting `prefers-reduced-motion`.
- `utils/clipboard.js` & `utils/exportUtils.js` — Clipboard copy helper (for direct Issue & Project URLs) and zero-dependency CSV/PDF report exporters rendered with a centered viewport overlay on `ReportsPage`.
