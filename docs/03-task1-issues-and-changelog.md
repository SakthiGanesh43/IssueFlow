# IssueFlow — Task 1 Issues, Enhancements & Changelog

> **Scope:** Documents all issues reported by the Project Owner during Task 1 review, their root causes, implemented fixes, database/API updates, and verification results.

---

## 1. Login 404, Port Conflict & Custom Seed Data

### Issues Reported
- `POST /api/v1/auth/login` returned `404` (`{"error":"API route not found"}`).
- Seeded demo users needed to be replaced with the Project Owner's exact team accounts.

### Root Cause & Resolution
- **Port Conflict:** Another local process was already listening on port `5000`. Updated IssueFlow's backend port to **`5050`** across `backend/.env`, `backend/.env.example`, `backend/src/config/env.js`, `frontend/.env`, `frontend/.env.example`, `frontend/src/services/api.js`, and `README.md`.
- **Seed Data Update:** Updated `backend/prisma/seed.js` and `frontend/src/pages/LoginPage.jsx` with:
  - **Sakthi Ganesh** (`sakthiganesh@gmail.com`) — `ADMIN`
  - **Nivas** (`nivas@gmail.com`) — `PROJECT_MANAGER`
  - **Venkatesh** (`venkatesh@gmail.com`) — `DEVELOPER`
  - **Gayatri** (`gayatri@gmail.com`) — `DEVELOPER`
  *(Development password for all seeded accounts: `Password123!`)*

---

## 2. CORS Error in Local Development

### Issue Reported
- Frontend requests to the backend API triggered a browser CORS error.

### Root Cause & Resolution
- `backend/src/app.js` originally allowed only the single exact origin `http://localhost:5173`.
- Updated `cors()` configuration in `backend/src/app.js` to accept comma-separated `CORS_ORIGIN` entries as well as any `http://localhost:*` or `http://127.0.0.1:*` origin in `development` mode, with explicit `methods` and `allowedHeaders` (`Content-Type`, `Authorization`) for preflight requests.

---

## 3. Task 1 Bug Fixes & Workflow Enhancements

### 3.1 Fixed Sidebar Layout & Independent Scrolling
- **Problem:** The sidebar and IssueFlow logo scrolled with the page instead of staying fixed in the viewport.
- **Root Cause:** `AppShell.jsx` used `min-h-screen` and `lg:static` on `<aside>`.
- **Fix:** Restructured `AppShell.jsx` into a viewport-locked `h-screen overflow-hidden` layout:
  - Sidebar (`<aside>`): Fixed height (`h-full`), fixed brand header (`shrink-0`), independently scrollable navigation (`flex-1 overflow-y-auto`), and fixed collapse footer (`shrink-0`).
  - Right column: Sticky top header (`shrink-0`) and independently scrollable main content area (`flex-1 overflow-y-auto`).

### 3.2 Timezone-Safe Issue Due-Date Validation
- **Problem:** Users could create or edit issues with past due dates.
- **Fix:**
  - Frontend (`formatters.js`, `CreateIssueModal.jsx`, `IssueDetailDrawer.jsx`): Added `getTodayDateString()` using local date components (avoiding UTC off-by-one rejection of today's date), set `min={todayStr}` on date inputs, and added inline validation errors.
  - Backend (`backend/src/validators/schemas.js`): Added `dueDateSchema` refinement comparing `YYYY-MM-DD` against `Asia/Kolkata` (`Intl.DateTimeFormat('en-CA')`) on both `POST /api/v1/issues` and `PATCH /api/v1/issues/:id`.

### 3.3 Kanban Board Status Consistency & Drag-and-Drop Fix
- **Problem:** Card status visibility, detail drawer status, and drag-and-drop transitions could fall out of sync.
- **Root Cause:** `KanbanPage.jsx` relied only on React `draggedIssueId` state without `dataTransfer` ID transfer or an in-flight update guard, and cards did not render an explicit status badge.
- **Fix:** Updated `KanbanPage.jsx` to transfer `issue.id` via `e.dataTransfer.setData('text/plain', issue.id)` / `getData('text/plain')`, added an `updatingIssueId` lock to prevent duplicate requests, and rendered the `STATUS_STYLES` status badge directly on every card matching the column and `IssueDetailDrawer`.

### 3.4 Admin User Management & Project Creation Workflow
- **Enhancement:** Restricted user and project creation to `Admin`, added Project Manager assignment on project creation, and added a dedicated Admin User Management screen.
- **Backend Changes:**
  - `backend/src/routes/auth.routes.js`: Removed public `POST /api/v1/auth/register`.
  - `backend/src/routes/users.routes.js`:
    - `GET /api/v1/users`: Admin sees all users (including inactive); non-admins see active users only.
    - `POST /api/v1/users` (**Admin only**): Provisions a new user with bcrypt-hashed initial password and application role.
    - `PATCH /api/v1/users/:id` (**Admin only**): Updates user details, application role, or `isActive` (blocks self-deactivation).
  - `backend/src/routes/projects.routes.js`: Restricted `POST /api/v1/projects` to `ADMIN` only, requiring `managerId` and assigning the Project Manager as `ownerId` and project member.
- **Frontend Changes:**
  - Created `frontend/src/pages/UsersPage.jsx` (`/users`, Admin-only) with user table, search/role filters, Create User modal, User Details modal, role selector, and Activate/Deactivate confirmation.
  - Updated `CreateProjectModal.jsx` with a required **Assign Project Manager** `SearchableSelect` and restricted **New Project** in `ProjectsPage.jsx` to `Admin`.

### 3.5 Independent Search Inputs (Header, Issues, Kanban)
- **Problem:** Typing in the topbar global search updated the Issues page search field.
- **Root Cause:** `AppContext.jsx` shared `globalSearch` / `setGlobalSearch` across `AppShell.jsx` and `IssuesPage.jsx`.
- **Fix:** Removed `globalSearch` from `AppContext.jsx`. `AppShell.jsx` (`headerSearch`), `IssuesPage.jsx` (`search`), and `KanbanPage.jsx` (`search` toolbar input) now maintain completely independent local state.

---

## 4. Issue 2 — Search Dark Mode Focus & Project Role Management

### 4.1 Search Input Dark Mode Focus Fix
- **Problem:** Search inputs in `KanbanPage.jsx`, `ProjectsPage.jsx`, `IssuesPage.jsx`, and `UsersPage.jsx` turned white on focus in Dark Mode.
- **Root Cause:** `focus:bg-white` was applied without a `dark:focus:bg-slate-800` override.
- **Fix:** Added `dark:focus:bg-slate-800`, `dark:focus:border-indigo-400`, `dark:focus:ring-indigo-400/20`, `dark:hover:border-slate-600`, and `dark:caret-indigo-400` across all search inputs while preserving Light Mode styling.

### 4.2 Project Role Management (`Project Manager`, `Lead`, `Developer`)
- **Database Migration:**
  - Updated `ProjectRole` enum in `backend/prisma/schema.prisma` to `PROJECT_MANAGER`, `LEAD`, `DEVELOPER` (default `DEVELOPER`).
  - Applied non-destructive migration `backend/prisma/migrations/20261208153000_update_project_roles/migration.sql` converting existing `MEMBER` rows to `DEVELOPER` without data loss.
- **Backend & Frontend:**
  - Updated `mappers.js`, `schemas.js`, `projects.routes.js`, `issues.routes.js`, and `seed.js`.
  - Kept **Application Roles** (`Admin`, `Project Manager`, `Developer`) strictly separate from **Project Roles** (`Project Manager`, `Lead`, `Developer`); updating a project role never alters `User.role`.
  - Added `PROJECT_ROLES` and `PROJECT_ROLE_STYLES` in `formatters.js` and updated `ProjectMembersPage.jsx`, `ProjectDetailPage.jsx` (Project Team summary), and `ProfilePage.jsx` (Project Memberships list).

---

## 5. Password Visibility Toggle & Admin Email Correction

### 5.1 Password Visibility Toggle (`Eye` / `EyeOff`)
- Created reusable `frontend/src/components/common/PasswordInput.jsx` using `Eye` (visible) and `EyeOff` (hidden) from `lucide-react` with `type="button"` so it never submits forms or disrupts validation, styled for Light and Dark modes.
- Applied to `LoginPage.jsx` and `UsersPage.jsx` (Create User modal).

### 5.2 Admin Email Correction
- Corrected `sakthiganesh@gamil.com` -> `sakthiganesh@gmail.com` in `backend/prisma/seed.js`, `frontend/src/pages/LoginPage.jsx`, `README.md`, and the seeded PostgreSQL user record.

---

## 6. Sidebar Branding & Logo Enhancement

- Created custom minimalist SVG logo component `frontend/src/components/common/IssueFlowLogo.jsx` (two workflow columns + `#14B8A6` teal resolution node on `#5146E5` indigo badge, zero gradients).
- Updated `AppShell.jsx` to display **IssueFlow** with subtitle **Workspace** (replacing `IssueFlow Engineering`).
- Updated `LoginPage.jsx` to use `IssueFlowLogo` and **Workspace** for consistent branding across Light and Dark modes.

---

## 7. Verification Summary

- **Migrations & Seed:** `npx prisma migrate deploy --config prisma7.config.ts`, `npm run prisma:generate`, and `npm run prisma:seed` succeeded cleanly.
- **API & RBAC Checks (against PostgreSQL on port `5050`):**
  - Admin (`sakthiganesh@gmail.com`), PM (`nivas@gmail.com`), and Developer (`venkatesh@gmail.com`, `gayatri@gmail.com`) logins returned `200`.
  - PM blocked (`403`) from `POST /api/v1/users` and `POST /api/v1/projects`.
  - Past due date rejected (`400`); today's IST date accepted (`201`).
  - Developer blocked (`403`) from unassigned project and from modifying project member roles; updating a member's project role left their application role unchanged.
- **Frontend Build:** `npm run build` in `frontend/` passed (`✓ built in 7.39s`).


---

## Task 3 & Task 4 Implementation Changelog (Implementation Complete — Browser Testing Pending User Verification)

- **Workspace Settings & Dynamic Sidebar Subtitle:** Removed `Default Issue View` and `Compact Table Density` controls; persisted `workspaceName` via `PATCH /api/v1/settings` and dynamically bound the sidebar logo subtitle (`IssueFlow` / `<Workspace Name>`) with truncation. *(Browser verification pending)*
- **Copy Issue & Project Links:** Added direct `Copy Link` buttons on `ProjectDetailPage`, `ProjectsPage` cards (`/projects/:id`), and `IssueDetailDrawer` (`/issues?issue=:id`) with automatic drawer hydration on `?issue=` and clipboard fallback/error handling. *(Browser verification pending)*
- **Reports Centered Viewport Overlay:** Moved PDF/CSV export animation to a viewport-level fixed centered overlay (`fixed inset-0 z-50`) with backdrop, scroll lock, 2s auto-close on success, and manual dismiss/retry on failure. *(Browser verification pending)*
- **Shared Rich Text Editor & `@` Mentions:** Replaced plain textareas in Comments, Issue Creation, and Project Creation/Editing with shared `RichTextEditor` + `RichTextContent` sanitizer and `@` workspace member mention autocomplete. *(Browser verification pending)*
- **Chatbot Navigation Behaviour & Transitions:** `AIAssistantWidget` now auto-closes on route changes and major modal/drawer openings while preserving conversation history, with smooth open/close animations. *(Browser verification pending)*
- **File Upload Auto-Dismiss & Persistent Errors:** `AttachmentsPanel`, `CreateProjectModal`, and `CreateIssueModal` auto-dismiss success notifications after 2 seconds while keeping error banners visible until manually dismissed or retried. *(Browser verification pending)*
- **Unified App & Auth Transitions:** Added route transitions on `<Outlet />`, open/close modal/drawer/chatbot transitions, and distinct `AuthTransitionOverlay` animations for login and logout (all respecting `prefers-reduced-motion`). *(Browser verification pending)*

### Task 4 Follow-Up Fixes (2026-12-11 — Browser Verification Pending User Testing)
- **Reports Export Overlay Portal Fix:** Rendered `ReportsPage.jsx` export overlay via `createPortal(..., document.body)` to escape the `transform` containing block on `AppShell`'s route transition wrapper, ensuring true viewport-fixed centering at any scroll position.
- **Mention Notification Plain-Text & Dispatch Fix:** Added `backend/src/utils/notificationText.js` (`extractReadableNotificationText`, `extractMentionUserIds`), wired `MENTION` + readable `COMMENT` notifications in `POST /api/v1/issues/:id/comments`, applied backward-compatible sanitization in `serializeNotification`, and added defensive `stripHtmlToText` + `AtSign` mention icon in `NotificationsPage.jsx` and `AppShell.jsx`.
- **Login & Logout 3-Second Minimum Duration:** Updated `login()` and `logout()` in `AppContext.jsx` (plus duplicate-submit guard in `LoginPage.jsx`) to enforce a minimum `3000ms` transition window on success without delaying API calls or masking authentication failures.
