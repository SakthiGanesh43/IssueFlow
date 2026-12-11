# IssueFlow – Complete Application Workflow Documentation

**Document Version:** 1.0  
**Last Updated:** 2026-12-11  
**Source of Truth:** Actual IssueFlow repository (`frontend/`, `backend/`, `backend/prisma/schema.prisma`)

---

## Table of Contents

1. [Application Overview](#1-application-overview)
2. [Authentication & User Workflow](#2-authentication--user-workflow)
3. [Workspace Workflow](#3-workspace-workflow)
4. [Project Management Workflow](#4-project-management-workflow)
5. [Issue Management Workflow](#5-issue-management-workflow)
6. [Comments, Mentions & Collaboration](#6-comments-mentions--collaboration)
7. [Notifications Workflow](#7-notifications-workflow)
8. [Attachments & File Management](#8-attachments--file-management)
9. [Reports & Export Workflow](#9-reports--export-workflow)
10. [Search & Navigation](#10-search--navigation)
11. [Chatbot & AI Workflow (Byro)](#11-chatbot--ai-workflow-byro)
12. [Settings Workflow](#12-settings-workflow)
13. [Technical Architecture & Data Flow](#13-technical-architecture--data-flow)
14. [End-to-End Workflow Diagrams](#14-end-to-end-workflow-diagrams)
15. [API Reference](#15-api-reference)
16. [Database Schema & ER Diagram](#16-database-schema--er-diagram)
17. [Local Development Workflow](#17-local-development-workflow)
18. [Troubleshooting & Known Limitations](#18-troubleshooting--known-limitations)

---

## 1. Application Overview

**IssueFlow** is a full-stack SaaS project management and software issue tracking workspace built for engineering teams. It unifies project planning, issue triage, Kanban boards, Gantt-style project timelines, file attachments, real-time notifications, analytics/exports, and an embedded AI assistant (**Byro**) into a single role-aware web application.

### Intended Users & Application Roles
1. **Admin (`ADMIN`)**: Manages workspace identity (`workspaceName`), provisions and edits user accounts, creates projects, assigns Project Managers, and has visibility across all workspace projects, issues, files, and activity.
2. **Project Manager (`PROJECT_MANAGER`)**: Manages assigned projects, updates project details, adds/removes Developers and Leads in their projects, triages and assigns issues, sets start/due dates, and reviews project analytics.
3. **Developer (`DEVELOPER`)**: Views assigned projects and issues, updates status on assigned issues, collaborates via rich-text comments and `@` mentions, uploads/downloads project & issue files, and tracks personal workload.

### Technology Stack & Responsibilities

| Layer | Technology | Responsibility |
|---|---|---|
| **Frontend UI** | React 19, Vite 8, Tailwind CSS v4, Lucide React | SPA rendering, responsive Light/Dark UI, transitions, modals, drawers, rich text editing |
| **Routing & State** | React Router DOM v7, React Context (`AppContext.jsx`) | Client-side routing, session hydration, shared workspace state, toast notifications |
| **Charts & Visualization** | Recharts v3 | Dashboard velocity/status charts and Reports priority, workload, and trend visualizations |
| **HTTP Client** | Axios (`frontend/src/services/api.js`) | Authenticated REST requests (`Bearer` JWT interceptor) and unified error extraction |
| **Backend API** | Node.js, Express 5, Helmet, CORS, `express-rate-limit` | REST API (`/api/v1/*`), JWT authentication, RBAC enforcement, rate limiting |
| **Validation & Security** | Zod v4, `bcryptjs`, `jsonwebtoken`, `multer` | Request schema validation, password hashing, JWT signing, safe multipart file uploads |
| **Database & ORM** | PostgreSQL, Prisma 7 (`@prisma/client` + `@prisma/adapter-pg`) | Relational persistence, foreign keys, indexes, and additive SQL migrations |
| **AI Integration** | Groq SDK (`openai/gpt-oss-120b`) | Grounded tool-calling assistant (Byro), rough-note issue drafting, issue summaries, project insights, report explanations |

---

## 2. Authentication & User Workflow

### End-to-End Login Flow
1. User enters work email and password in `LoginPage.jsx` (`POST /api/v1/auth/login`).
2. `LoginPage.jsx` validates email syntax and minimum password length, prevents duplicate submissions, and displays `AuthTransitionOverlay` (`mode="login"`).
3. Backend (`backend/src/routes/auth.routes.js`) looks up the user by lowercase email, confirms `isActive === true`, and compares the password against `passwordHash` using `bcryptjs`.
4. On failure (`401 Unauthorized`), the frontend immediately hides the overlay and displays the error banner without showing a success state.
5. On success, backend returns a signed JWT (`sub: user.id, role: user.role`) and serialized user object including `mustChangePassword`.
6. Frontend (`AppContext.jsx`) persists the JWT in `localStorage` (`issueflow-token`), hydrates workspace data (if `!mustChangePassword`), and maintains a minimum **3-second** login transition window before entering the workspace.

### Mandatory First-Login Password Change
- Accounts provisioned by an Admin via `POST /api/v1/users` are created with `mustChangePassword: true`.
- `authenticateJWT` (`backend/src/middleware/auth.js`) rejects all protected endpoints with `403 PASSWORD_CHANGE_REQUIRED` except `GET /api/v1/auth/me` and `POST /api/v1/auth/change-password`.
- `App.jsx` redirects any authenticated user with `mustChangePassword === true` exclusively to `/change-password` (`ChangePasswordPage.jsx`) until they set a personal password (`>= 8` chars, distinct from current password).

### Session Restore & Logout
- On page reload, `AppContext.jsx` reads `issueflow-token` and calls `GET /api/v1/auth/me`. Invalid/expired tokens (`401`) clear local storage and redirect to `/login`.
- Clicking **Sign out** triggers `AuthTransitionOverlay` (`mode="logout"`) for a minimum **3-second** transition window, clears `issueflow-token` and in-memory state (`currentUser`, `projects`, `issues`, `comments`, `activityLogs`, `notifications`), and returns to `/login`.

---

## 3. Workspace Workflow

- IssueFlow operates as a single-tenant workspace persisted in the `workspace_settings` table (`id: "default"`, `workspaceName`).
- **Dynamic Branding:** `AppContext.jsx` loads `GET /api/v1/settings` during hydration. `AppShell.jsx` renders **IssueFlow** permanently as the top line and dynamically renders `settings.workspaceName` beneath it with truncation for long names.
- **Workspace Name Updates:** Admins can update `workspaceName` on `/settings` (`PATCH /api/v1/settings`). Non-admin users see the field read-only (`403` enforced on backend). Updates persist in PostgreSQL and reflect immediately in the sidebar header without page refresh.
- **User Provisioning:** Admins manage workspace accounts at `/users` (`GET/POST /api/v1/users`, `PATCH /api/v1/users/:id`), supporting account creation (with `UserTransferAnimation`), detail editing, role changes, and activation/deactivation.

---

## 4. Project Management Workflow

- **Creation (`Admin` only):** `CreateProjectModal.jsx` -> `POST /api/v1/projects`. Validates unique uppercase project `key` (2–8 chars), name, rich-text description, status (`Active`, `On Hold`, `Archived`), and required Project Manager (`managerId`). Automatically adds the assigned manager (and Admin creator) to `project_members`. Optional project files can be uploaded immediately post-creation via `PendingFilesPicker.jsx`.
- **Listing (`/projects`):** `GET /api/v1/projects` returns all projects for Admins and only member projects for PMs/Developers. Cards display DB-calculated completion progress, open/resolved counts, plain-text description excerpts (`stripHtmlToText`), and direct **Copy Link** buttons.
- **Project Details (`/projects/:projectId`):** Organized into four tabs:
  - **Overview:** Summary KPI cards (with `CountUpNumber`), Byro Project Insights, Project Team list, and Recent Project Activity.
  - **Issues:** Project-scoped issue table with multi-select filters (`Status`, `Priority`, `Type`, `Assignee`) and clickable KPI filter cards.
  - **Timeline:** Interactive Day/Week/Month Gantt roadmap (`ProjectTimelineTab.jsx`) backed by `GET /api/v1/projects/:id/timeline`.
  - **Files:** Project attachment library (`AttachmentsPanel.jsx`) backed by `/api/v1/files/project/:projectId`.
- **Editing & Membership:**
  - `PATCH /api/v1/projects/:id` enforces `canEditProjectDetails`: allowed for `ADMIN` and assigned `PROJECT_MANAGER`; blocked (`403`) for `DEVELOPER`.
  - `/projects/:projectId/members` manages project-specific roles (`Project Manager`, `Lead`, `Developer`) independently of global Application Roles (`Admin`, `Project Manager`, `Developer`).

---

## 5. Issue Management Workflow

- **Creation Entry Points:** Header **New Issue** button, `/issues` **New Issue**, Project Details **Add Issue**, global **`C`** keyboard shortcut (guarded against text inputs and open dialogs), and Byro chat issue drafting.
- **Issue Keys:** Generated per project on the backend (`<PROJECT_KEY>-<nextNumber>`, e.g., `CORE-101`).
- **Fields:** `title`, rich-text `description`, `type` (`Bug`, `Feature`, `Improvement`, `Task`), `status` (`Open`, `In Progress`, `In Review`, `Resolved`, `Closed`), `priority` (`Critical`, `High`, `Medium`, `Low`), `severity` (`Blocker`, `Major`, `Minor`, `Trivial`), `assigneeId`, `labels`, optional `startDate`, and optional `dueDate` (validated `>= today` in `APP_TIMEZONE` and `startDate <= dueDate`).
- **Status Workflow:** Any valid status transition between `Open`, `In Progress`, `In Review`, `Resolved`, and `Closed` is supported via `PATCH /api/v1/issues/:id` (from Issues table inline dropdowns, Kanban drag-and-drop / quick-move arrows, or `IssueDetailDrawer`).
- **Role-Based Field Enforcement:** Developers can update `status` on issues assigned to them and edit `title`/`description` on issues they reported, but backend `PATCH /api/v1/issues/:id` returns `403` if a Developer attempts to modify `priority`, `severity`, `assigneeId`, `startDate`, or `dueDate`.
- **Audit Logging:** Creating an issue or changing `status`, `priority`, `assigneeId`, or comments creates `ActivityLog` entries persisted in PostgreSQL.
- **Direct Links:** Clicking **Copy Link** in `IssueDetailDrawer` copies `/issues?issue=<id>`; opening that URL automatically opens `IssueDetailDrawer` for that issue if authorized.

---

## 6. Comments, Mentions & Collaboration

- **Shared Rich Text Editor:** `RichTextEditor.jsx` provides Bold, Italic, Underline, Bullet Lists, Numbered Lists, safe Links (`http://`, `https://`, `mailto:`), and `@` user mention autocomplete.
- **Mention Identity vs. Readable Previews:**
  - In the editor, selecting a teammate inserts `<span class="mention-chip" data-mention-id="<uuid>" data-mention-name="<Name>">@Name</span>`.
  - `comment.body` stores sanitized HTML in PostgreSQL (`comments` table) so formatting, links, and mention chips render accurately via `RichTextContent.jsx` (`DOMParser` allowlist sanitizer).
  - On `POST /api/v1/issues/:id/comments`, the backend (`backend/src/utils/notificationText.js`) extracts valid `data-mention-id` UUIDs for recipient targeting and converts the rich HTML into clean plain text (`@Name message...`, decoding `&nbsp;` and stripping tags) for notification previews.
- **Author-Only Edit & Delete:** `PATCH /api/v1/issues/:id/comments/:commentId` and `DELETE /api/v1/issues/:id/comments/:commentId` strictly enforce `existingComment.authorId === req.user.id` (`403` otherwise) and record `COMMENT_EDITED` / `COMMENT_DELETED` activity logs.

---

## 7. Notifications Workflow

- **Triggers:**
  - `ASSIGNED`: Created when an issue is created with an assignee or reassigned to another user.
  - `MENTION`: Created for each active user referenced via `data-mention-id` in a new comment (excluding the author).
  - `COMMENT`: Created for the issue assignee when someone else comments (if not already notified via `MENTION`).
- **Safe Display & Backward Compatibility:**
  - `serializeNotification` (`backend/src/utils/mappers.js`) runs `extractReadableNotificationText` on every notification message, ensuring even legacy rows containing raw HTML are served as clean text.
  - `NotificationsPage.jsx` and the `AppShell.jsx` header bell popover also pass `n.message` through `stripHtmlToText` as plain React text nodes (no `dangerouslySetInnerHTML`).
- **Read State & Navigation:** Users filter `All` vs `Unread`, mark individual notifications read (`PATCH /api/v1/notifications/:id/read`), mark all read (`PATCH /api/v1/notifications/read-all`), and click any notification to open its linked issue in `IssueDetailDrawer`.

---

## 8. Attachments & File Management

- **Storage Architecture:** Binary contents are saved on the server filesystem under `backend/uploads/` using randomized UUID filenames (`crypto.randomUUID() + safeExt`). Metadata and relationships are stored in PostgreSQL (`attachments` table).
- **Validation & Security (`backend/src/routes/files.routes.js`):**
  - `multer` enforces `10 MB` max per file and `5` files max per request.
  - Allowlisted extensions/MIME types: images (`png/jpg/jpeg/gif/webp`), `pdf`, `txt`, `csv`, `json`, `md`, Office docs (`doc/docx/xls/xlsx`), `zip`. Executables (e.g., `.exe`, `.sh`) are rejected with `400`.
  - Path traversal is prevented via `path.basename` + `path.resolve` prefix verification against `UPLOAD_ROOT`.
  - Orphaned disk files are automatically unlinked if DB insertion fails or when an attachment is deleted.
- **Access Control:** Listing, uploading, previewing (`GET /:fileId/preview`), and downloading (`GET /:fileId/download`) require JWT auth and project membership (`ADMIN` or member of the file's project). Deleting (`DELETE /:fileId`) is restricted to `ADMIN`, `PROJECT_MANAGER`/`LEAD` on the project, or the original uploader.
- **Upload UX:** `AttachmentsPanel.jsx` and `PendingFilesPicker.jsx` display `InlineTransferBanner.jsx` inside the attachment area; successful uploads auto-dismiss after 2 seconds, while failures remain visible with filenames and a Retry action until dismissed.

---

## 9. Reports & Export Workflow

- **Data Retrieval & Filtering (`ReportsPage.jsx`):** Combines `Projects` multi-select, `Assignee` multi-select, and `From`/`To` date range filters (plus `All`, `7d`, `30d` presets) over authorized workspace issues.
- **Visualizations:** KPI cards (`Total Issues`, `Resolution Rate`, `Critical / Blocker`, `In Review` with `CountUpNumber`), `Issues by Priority`, `Team Workload (Open vs Resolved)`, `Weekly Resolution Trend` (developer-scoped for Developers), and `Issue Types & Status Matrix`, each with consistent empty states when no matching data exists.
- **Exports (`frontend/src/utils/exportUtils.js`):**
  - **CSV:** Generates RFC-4180 UTF-8 CSV of currently filtered issues.
  - **PDF:** Zero-dependency multi-page PDF 1.4 generator including title, timestamp, applied filters, KPIs, priority/status breakdowns, and filtered issue rows.
- **Viewport-Centered Overlay:** Both exports render `InlineTransferBanner` inside a `createPortal(..., document.body)` fixed viewport overlay (`fixed inset-0 z-[80]`), centering on the visible screen regardless of scroll position, auto-closing 2s after success, and staying open on failure until dismissed or retried.

---

## 10. Search & Navigation

- **Independent Search States:**
  - **Global Header Search (`AppShell.jsx`):** Quick-jump issue lookup opening `IssueDetailDrawer`.
  - **Issues Page Search (`/issues`):** Independent table filter paired with multi-select filters and URL query param sync (`?project=`, `?status=`, `?priority=`, `?assignee=`, `?overdue=`, `?issue=`).
  - **Kanban Search (`/kanban`):** Independent card filter.
  - **Projects Search (`/projects`):** Independent project name/key filter.
- **Navigation & Scroll Reset:** Fixed sidebar + sticky top header + independently scrollable `<main>`. Navigating between routes resets `<main>` scroll position to top (`0`), plays a subtle route entrance transition, and automatically closes the Byro chatbot if open.
- **Keyboard Shortcuts:** `C` opens **Create New Issue** (when not focused in an input/textarea/select/contentEditable or inside a dialog); `Escape` closes active modals and `IssueDetailDrawer`.

---

## 11. Chatbot & AI Workflow (Byro)

- **Backend AI Layer (`backend/src/ai/`):** Powered by Groq (`openai/gpt-oss-120b`), authenticated via `authenticateJWT`, and rate-limited (`30` req/15 min per user on `/api/v1/ai`).
- **Implemented AI Capabilities:**
  1. **Conversational Q&A (`POST /api/v1/ai/chat`):** Uses backend Prisma tools (`get_user_summary`, `retrieve_projects`, `retrieve_issues`) strictly scoped to `req.user` permissions. Never grants the LLM direct SQL/database access. Session-only chat history (no DB conversation table).
  2. **Chat-Based Issue Drafting (`prepare_issue_draft`):** Drafts structured issue cards (`IssueDraftCard.jsx`) from rough descriptions and requires explicit user confirmation before calling `POST /api/v1/issues`.
  3. **Interactive Visual Navigation Guides (`GET /api/v1/ai/guides/:guideId`):** 16 role-aware predefined guides in `guideRegistry.js` using safe `data-tour` selectors (`GuidedTourOverlay.jsx`), auto-minimizing Byro during tours and restoring afterward.
  4. **In-Form Issue Drafting (`POST /api/v1/ai/issues/draft`):** Generates title, description, priority, severity, and labels from rough notes in `CreateIssueModal.jsx`.
  5. **Issue Summary (`POST /api/v1/ai/issues/:id/summary`):** Summarizes documented facts vs. AI recommendations in `IssueDetailDrawer.jsx`.
  6. **Project Insights (`POST /api/v1/ai/projects/:id/insights`):** Analyzes live project KPIs and bottlenecks in `ProjectDetailPage.jsx`.
  7. **Report Explanation (`POST /api/v1/ai/reports/explain`):** Explains delivery metrics and trends in `ReportsPage.jsx`.

---

## 12. Settings Workflow

- **Workspace & Appearance (`/settings`):**
  - **Workspace Name** (Admin editable, persisted in `workspace_settings`, reflected live in sidebar logo).
  - **Theme Appearance** (`Light Mode` / `Dark Mode`, persisted in `users.preferences` JSON and `localStorage`).
- **Notifications Tab:** Toggles for `emailMentions`, `emailAssignments`, `dueDateReminders`, and `weeklyDigest` persisted per user in `users.preferences`.
- **Profile (`/profile`):** Personal info updates (`PATCH /api/v1/auth/me`) and self-service password change (`POST /api/v1/auth/change-password`).

---

## 13. Technical Architecture & Data Flow

- **Frontend (`frontend/src/`):** `AppProvider` (`AppContext.jsx`) centralizes auth session, workspace entities, and CRUD actions; Axios `api.js` injects `Authorization: Bearer <token>` and normalizes error payloads.
- **Backend (`backend/src/`):** Layered Express 5 architecture (`app.js` -> `middleware/{auth,validate,errorHandler}.js` -> `routes/*.routes.js` -> `validators/schemas.js` -> `utils/{mappers,notificationText,errors}.js` -> `config/prisma.js`).
- **Error Handling:** Typed `AppError` subclasses (`BadRequestError 400`, `UnauthorizedError 401`, `ForbiddenError 403`, `NotFoundError 404`, `ConflictError 409`) handled centrally in `errorHandler.js`.

---

## 14. End-to-End Workflow Diagrams

### A. Overall Application Flow
```mermaid
flowchart LR
  Login["Login Page"] --> Auth["JWT Auth & RBAC"]
  Auth --> Dash["Dashboard & Workspace"]
  Dash --> Proj["Projects & Members"]
  Proj --> Issues["Issues / Kanban / Timeline"]
  Issues --> Collab["Comments, @Mentions & Files"]
  Collab --> Notif["Notifications"]
  Issues --> Reports["Reports & PDF/CSV Exports"]
  Dash --> Byro["Byro AI Assistant"]
```

### B. Authentication Flow
```mermaid
sequenceDiagram
  participant U as User
  participant FE as LoginPage / AppContext
  participant API as POST /api/v1/auth/login
  participant DB as PostgreSQL

  U->>FE: Submit email & password
  FE->>FE: Show Login Animation (min 3s)
  FE->>API: POST /auth/login
  API->>DB: Find active user & bcrypt.compare
  alt Invalid credentials
    API-->>FE: 401 Unauthorized
    FE-->>U: Hide animation & show error
  else Valid credentials
    API-->>FE: 200 { token, user }
    FE->>FE: Save JWT & hydrate workspace
    FE->>FE: Complete remaining 3s window
    alt mustChangePassword = true
      FE-->>U: Redirect to /change-password
    else Normal login
      FE-->>U: Transition to Dashboard
    end
  end
```

### C. Workspace & Project Flow
```mermaid
flowchart TD
  WS["WorkspaceSetting (workspaceName)"] --> Header["Sidebar Logo Subtitle"]
  Admin["Admin User"] -->|Creates| Proj["Project"]
  Admin -->|Assigns| PM["Project Manager"]
  PM -->|Adds Members| Mem["ProjectMember (PM / Lead / Developer)"]
  Proj --> Issues["Project Issues"]
  Proj --> Files["Project Attachments"]
```

### D. Issue Lifecycle
```mermaid
stateDiagram-v2
  [*] --> Open
  Open --> InProgress: Assign / Start Work
  InProgress --> InReview: Submit for Review
  InReview --> Resolved: Approve / Fix Verified
  InReview --> InProgress: Request Changes
  Resolved --> Closed: Final Sign-off
  Closed --> Open: Reopen
```

### E. Comment & Mention Notification Flow
```mermaid
sequenceDiagram
  participant A as Author
  participant RTE as RichTextEditor
  participant API as POST /issues/:id/comments
  participant DB as PostgreSQL
  participant R as Mentioned Recipient

  A->>RTE: Type @Name + formatted comment
  RTE->>API: Submit sanitized HTML body
  API->>DB: Save Comment (full rich HTML)
  API->>API: extractMentionUserIds & extractReadableNotificationText
  API->>DB: Create MENTION Notification (plain readable text)
  API-->>RTE: 201 { comment, activityLog }
  R->>API: GET /notifications
  API-->>R: Serialized readable notification text
```

### F. API Request Flow
```mermaid
flowchart LR
  FE["React Component"] --> Axios["api.js (+ Bearer JWT)"]
  Axios --> Express["Express 5 Router"]
  Express --> MW["authenticateJWT + validateRequest (Zod)"]
  MW --> RBAC["Role & Project Membership Check"]
  RBAC --> Prisma["Prisma 7 Client"]
  Prisma --> PG["PostgreSQL"]
  PG --> Mapper["mappers.js Serializer"]
  Mapper --> FE
```

### G. File Upload Flow
```mermaid
flowchart LR
  User["Select Files (max 5, 10MB)"] --> Multer["multer (diskStorage + allowlist)"]
  Multer --> Disk["backend/uploads/<uuid>.<ext>"]
  Multer --> Route["POST /api/v1/files/:type/:id"]
  Route --> Auth["Verify Project Membership"]
  Auth --> DB["Insert Attachment Metadata (PostgreSQL)"]
  DB --> UI["InlineTransferBanner (2s auto-close on success)"]
```

### H. Report Generation Flow
```mermaid
flowchart LR
  Filters["Project + Assignee + Date Filters"] --> Scope["Filter Authorized Issues"]
  Scope --> Charts["Recharts & KPI CountUp"]
  Scope --> Export["Export CSV / PDF"]
  Export --> Portal["Viewport Portal Overlay (document.body)"]
  Portal --> Blob["Generate Blob & Trigger Download"]
```

### I. AI Chatbot Flow (Byro)
```mermaid
sequenceDiagram
  participant U as User
  participant W as AIAssistantWidget
  participant AI as POST /api/v1/ai/chat
  participant Tools as contextTools.js (Prisma)
  participant Groq as Groq API

  U->>W: Ask question / how-to / draft issue
  W->>AI: Send message + session history + route
  AI->>Groq: System prompt + tool definitions
  Groq-->>AI: Tool call (e.g. retrieve_issues)
  AI->>Tools: Execute user-scoped Prisma query
  Tools-->>AI: Verified DB results
  AI->>Groq: Return tool output
  Groq-->>AI: Grounded Markdown reply (+ optional guide/draft)
  AI-->>W: JSON response
```

---

## 15. API Reference

All endpoints are prefixed with `/api/v1` and return `{ success: true, data: ... }` or `{ success: false, error: { code, message, details } }`.

### Health & Auth
- `GET /health` (Public) — Health status (`{ status: 'ok', service: 'issueflow-api' }`).
- `POST /auth/login` (Public, rate-limited) — Body `{ email, password }` -> `{ token, user }`.
- `GET /auth/me` (JWT) — Returns `{ user }`.
- `PATCH /auth/me` (JWT) — Body `{ name?, jobTitle?, department?, timezone? }` -> `{ user }`.
- `POST /auth/change-password` (JWT) — Body `{ currentPassword, newPassword, confirmPassword }` -> `{ token, user }`.

### Users
- `GET /users` (JWT) — Admin sees all users; others see active users.
- `POST /users` (JWT, `ADMIN`) — Creates user with `mustChangePassword: true` -> `201 { user }`.
- `PATCH /users/:id` (JWT, `ADMIN`) — Updates name, email, role, jobTitle, department, timezone, or `isActive`.

### Projects & Timeline
- `GET /projects` (JWT) — Scoped to all (Admin) or member projects.
- `POST /projects` (JWT, `ADMIN`) — Creates project & assigns PM -> `201 { project }`.
- `GET /projects/:id` (JWT, Project Access) — Single project with members.
- `PATCH /projects/:id` (JWT, `ADMIN` or assigned `PROJECT_MANAGER`) — Updates name, description, status.
- `GET /projects/:id/timeline` (JWT, Project Access) — Returns `{ project, issues, capabilities }`.
- `POST /projects/:id/members` (JWT, `ADMIN`/`PM`/`LEAD`) — Adds existing user with `projectRole`.
- `PATCH /projects/:id/members/:userId` (JWT, `ADMIN`/`PM`/`LEAD`) — Updates member's `projectRole`.
- `DELETE /projects/:id/members/:userId` (JWT, `ADMIN`/`PM`/`LEAD`) — Removes member (blocks removing last member).

### Issues & Comments
- `GET /issues` (JWT) — Role-scoped issues with labels.
- `POST /issues` (JWT, Project Access) — Creates issue with optional `startDate`/`dueDate`/`labels` -> `201 { issue }`.
- `GET /issues/:id` (JWT, Project Access) — Returns `{ issue, comments, activityLogs }`.
- `PATCH /issues/:id` (JWT, Project Access + Developer field restrictions) — Updates issue & writes `ActivityLog`.
- `DELETE /issues/:id` (JWT, `ADMIN`/`PM`/`LEAD`) — Deletes issue.
- `POST /issues/:id/comments` (JWT, Project Access) — Adds rich-text comment, creates `MENTION` & `COMMENT` notifications -> `201 { comment, activityLog }`.
- `PATCH /issues/:id/comments/:commentId` (JWT, Author only) — Edits own comment.
- `DELETE /issues/:id/comments/:commentId` (JWT, Author only) — Deletes own comment.

### Files & Attachments
- `GET /files/project/:projectId` / `POST /files/project/:projectId` (JWT, Project Access) — List/upload project files.
- `GET /files/issue/:issueId` / `POST /files/issue/:issueId` (JWT, Project Access) — List/upload issue files.
- `GET /files/:fileId/preview` / `GET /files/:fileId/download` (JWT, Project Access) — Stream inline preview or download.
- `DELETE /files/:fileId` (JWT, Uploader / `ADMIN` / `PM` / `LEAD`) — Deletes DB record and disk file.

### Reports, Notifications, Settings & AI
- `GET /reports/summary` (JWT, optional `?projectId=`) — Role-aware counts, `weeklyTrend`, `developerResolutionTrend`, and role-filtered `recentActivity`.
- `GET /notifications` (JWT), `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`.
- `GET /settings` (JWT), `PATCH /settings` (JWT; `workspaceName` requires `ADMIN`).
- `POST /ai/chat`, `GET /ai/guides/:guideId`, `POST /ai/issues/draft`, `POST /ai/issues/:id/summary`, `POST /ai/projects/:id/insights`, `POST /ai/reports/explain` (JWT, AI rate-limited).

---

## 16. Database Schema & ER Diagram

```mermaid
erDiagram
  USER ||--o{ PROJECT : owns
  USER ||--o{ PROJECT_MEMBER : joins
  PROJECT ||--o{ PROJECT_MEMBER : has
  PROJECT ||--o{ ISSUE : contains
  USER ||--o{ ISSUE : reports
  USER ||--o{ ISSUE : assigned_to
  ISSUE ||--o{ ISSUE_LABEL : tagged
  LABEL ||--o{ ISSUE_LABEL : applied
  ISSUE ||--o{ COMMENT : has
  USER ||--o{ COMMENT : writes
  ISSUE ||--o{ ACTIVITY_LOG : tracks
  USER ||--o{ ACTIVITY_LOG : performs
  USER ||--o{ NOTIFICATION : receives
  ISSUE ||--o{ NOTIFICATION : triggers
  PROJECT ||--o{ ATTACHMENT : has
  ISSUE ||--o{ ATTACHMENT : has
  USER ||--o{ ATTACHMENT : uploads
```

**Models (`backend/prisma/schema.prisma`):**
- `User` (`users`): `id` (UUID PK), `email` (Unique), `passwordHash`, `role` (`ADMIN|PROJECT_MANAGER|DEVELOPER`), `isActive`, `mustChangePassword`, `preferences` (JSON).
- `Project` (`projects`): `id` (UUID PK), `key` (Unique), `name`, `description`, `status`, `ownerId` (FK -> `users`).
- `ProjectMember` (`project_members`): `id` (UUID PK), `projectId`, `userId`, `projectRole` (`PROJECT_MANAGER|LEAD|DEVELOPER`), unique `(projectId, userId)`.
- `Issue` (`issues`): `id` (UUID PK), `issueKey` (Unique), `projectId`, `title`, `description`, `type`, `status`, `priority`, `severity`, `reporterId`, `assigneeId`, `startDate`, `dueDate`. Indexes on `(projectId, status)`, `(assigneeId, status)`, `(priority, createdAt)`.
- `Label` / `IssueLabel`, `Comment`, `ActivityLog`, `Notification`, `WorkspaceSetting`, and `Attachment` (`attachments` with indexes on `(projectId, createdAt)` and `(issueId, createdAt)`).

---

## 17. Local Development Workflow

### Prerequisites
- Node.js 20+, PostgreSQL 15+, npm.

### Setup & Startup
1. **Install dependencies:**
   - `cd backend && npm install`
   - `cd frontend && npm install`
2. **Configure environment variables:**
   - `backend/.env`:
     ```env
     PORT=5050
     NODE_ENV=development
     DATABASE_URL="postgresql://<user>:<password>@localhost:5432/issueflow"
     JWT_SECRET="<strong-random-secret>"
     JWT_EXPIRES_IN="7d"
     CORS_ORIGIN="http://localhost:5173"
     GROQ_API_KEY="<your-groq-api-key>"
     GROQ_MODEL="openai/gpt-oss-120b"
     ```
   - `frontend/.env`:
     ```env
     VITE_API_URL=http://localhost:5050/api/v1
     ```
3. **Database migrations & seed:**
   - `cd backend && npx prisma migrate deploy --config prisma7.config.ts`
   - `cd backend && npx prisma generate --config prisma7.config.ts`
   - `cd backend && npx prisma db seed` (idempotent, non-destructive)
4. **Run locally:**
   - Backend: `cd backend && npm start` -> `http://localhost:5050`
   - Frontend: `cd frontend && npm run dev` -> `http://localhost:5173`

---

## 18. Troubleshooting & Known Limitations

- **Port 5050 vs 5000:** Backend defaults to `5050` to avoid conflicts with local system services on port `5000`.
- **Auth Rate Limiting (`429`):** `authLimiter` in `backend/src/app.js` limits `/api/v1/auth` to `100` requests per 15 minutes (including `GET /auth/me` on full page reloads).
- **Local Disk File Storage:** Attachments are stored in `backend/uploads/` on local disk; cloud deployment requires migrating storage to an object store (see Hosting Plan).
- **Timeline Dependencies & Milestones:** Schema does not yet model issue-to-issue dependencies or custom project milestones; Timeline shows real `startDate`/`dueDate` bars, due-date markers, undated indicators, and `Project.createdAt`.
- **Groq AI Dependency:** Byro requires a valid `GROQ_API_KEY` in `backend/.env`; if missing or quota-limited, AI endpoints return structured error messages without disrupting core workspace features.
