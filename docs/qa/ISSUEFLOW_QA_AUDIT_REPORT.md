# IssueFlow – Comprehensive QA Audit Report

**Audit Date:** 2026-12-09  
**Audited Environment:** Frontend `http://localhost:5174` (Vite + React 19 + Tailwind CSS v4) | Backend `http://localhost:5050` (Express 5 + Prisma 7 + PostgreSQL) | Isolated API Verification `http://127.0.0.1:5059`  
**Audit Scope:** Full-stack discovery, UI/Theme (Light & Dark), Responsive (`1920x1080`, `1366x768`, `768x1024`, `390x844`), Functional, RBAC, Validation, E2E, Console/Network, Accessibility, and Performance.  
**Safety Compliance:** Zero source code, configuration, or database schema changes were made during this audit. All seeded records remained intact.

---

## Summary by Severity

| Severity | Count |
|---|---:|
| Critical | 0 |
| High | 5 |
| Medium | 10 |
| Low | 7 |
| **Total Confirmed Issues** | **22** |

---

## High Severity Issues

### QA-001: Unhandled Prisma Error (`HTTP 500`) on Invalid UUID Route Parameters
- **Category:** Backend / API
- **Severity:** High
- **Page:** `/issues/:id`, `/projects/:id` (API endpoints `GET /api/v1/issues/:id`, `GET /api/v1/projects/:id`)
- **Component:** `backend/src/routes/issues.routes.js`, `backend/src/routes/projects.routes.js`
- **Description:** Passing a non-UUID string (e.g., `not-a-uuid`) to `GET /api/v1/issues/:id` or `GET /api/v1/projects/:id` passes directly to Prisma `findUnique({ where: { id } })`, causing an unhandled `PrismaClientKnownRequestError` (`P2007` invalid input syntax for type uuid) and returning `HTTP 500`.
- **Steps to Reproduce:**
  1. Authenticate as Admin.
  2. Send `GET /api/v1/issues/not-a-uuid` or `GET /api/v1/projects/not-a-uuid`.
- **Expected Result:** `HTTP 400 Bad Request` or `HTTP 404 Not Found` with a structured validation/not-found error message.
- **Actual Result:** Returns `HTTP 500 Internal Server Error` (`"An unexpected server error occurred."`) and logs unhandled Prisma stack traces.
- **Evidence:** API QA run (`ERR-01` in `task-819.log` lines 16–85: `code: 'P2007'`, `invalidIssue=500`, `invalidProj=500`).
- **Root Cause:** Missing UUID format validation middleware on `:id` route params and missing `P2007` mapping in `errorHandler.js`.
- **Test Status:** Confirmed

---

### QA-002: Auth Rate Limiter Counts Session Restores (`GET /auth/me`) and Shows Raw HTTP 429 Error on Login
- **Category:** Backend / API / UX
- **Severity:** High
- **Page:** `/login` and global session restoration (`GET /api/v1/auth/me`, `POST /api/v1/auth/login`)
- **Component:** `backend/src/app.js` (`authLimiter`), `frontend/src/pages/LoginPage.jsx`
- **Description:** `authLimiter` (`max: 100` per 15 minutes) is mounted on `/api/v1/auth`, which includes `GET /api/v1/auth/me` called on every page load/reload. Rapid navigation or reloads exhaust the quota across all auth endpoints and return `express-rate-limit` default response without a structured JSON `error.message`, causing `/login` to display `"Request failed with status code 429"`.
- **Steps to Reproduce:**
  1. Perform ~50 page reloads or route navigations across viewports within 15 minutes.
  2. Attempt to sign in at `/login`.
- **Expected Result:** Only authentication-mutation endpoints (`/login`, `/change-password`) should be rate-limited, returning structured JSON with a user-friendly message (`"Too many attempts. Please wait a moment and try again."`).
- **Actual Result:** `GET /api/v1/auth/me` and `POST /api/v1/auth/login` return `HTTP 429`, and `/login` renders `"Request failed with status code 429"`.
- **Evidence:** Browser subagent `4974c1e7` steps 116, 157, 196 (`final_step_196.png`); `backend/src/app.js` lines 48–59.
- **Root Cause:** `app.use('/api/v1/auth', authLimiter, authRoutes)` wraps all `/auth` routes and uses default plain-text `rateLimit` handler instead of JSON `{ success: false, error: { message } }`.
- **Test Status:** Confirmed

---

### QA-003: Floating `"Ask Byro"` Button Overlaps Interactive Controls & Content Across Multiple Pages
- **Category:** UI / Responsive
- **Severity:** High
- **Page:** `/`, `/projects` (mobile), `/projects/:id`, `/reports`, `/profile`, `/settings`
- **Component:** `frontend/src/components/ai/AIAssistantWidget.jsx`
- **Description:** The fixed bottom-right `"Ask Byro"` FAB sits directly on top of primary buttons, links, and chart/card data when scrolled to the bottom of pages.
- **Steps to Reproduce:**
  1. Navigate to `/profile` at `1366x768` and scroll to `Security & Change Password` — FAB overlaps the primary **`Update Password`** submit button.
  2. Navigate to `/settings` at `1366x768` or `390x844` — FAB overlaps `Manage in Projects` link / `"Project-Based Team Management"` text.
  3. Navigate to `/reports` — FAB overlaps `Venkatesh` x-axis label and `"0 Closed"` status box.
  4. Navigate to `/projects/:id` or `/` — FAB overlaps `Recent Activity` / `Closed 0` inside `Status Breakdown`.
- **Expected Result:** Main scrollable content should include sufficient bottom padding (`pb-20`) or the FAB should dock without obscuring interactive submit buttons or data labels.
- **Actual Result:** `"Ask Byro"` covers buttons (`Update Password`), links (`Manage in Projects`), and chart/card text.
- **Evidence:** Screenshots `step_35_shot_1.png`, `step_55_shot_2_reports_light.png`, `step_72_shot_3_profile_pw_mismatch_dark.png`, `step_76_shot_3_settings_saved_light.png`, `step_87_shot_3_mobile_projects.png`, `step_16_shot_1_reports_bottom_all.png`.
- **Root Cause:** `<main>` lacks bottom clearance (`pb-20`/`pb-24`) to account for the `fixed bottom-5 right-5` floating assistant trigger.
- **Test Status:** Confirmed

---

### QA-004: `/issues` Table Overflows Horizontally (`1200px` in `1054.67px`), Hiding `Due Date` Column at `1366x768`
- **Category:** UI / Responsive
- **Severity:** High
- **Page:** `/issues`
- **Component:** `frontend/src/pages/IssuesPage.jsx`
- **Description:** At standard laptop resolution (`1366x768`), the Issues table renders at `1200px` wide inside a `1054.67px` container (`145.3px` overflow), pushing the entire `Due Date` column off the right edge. Additionally, the search input (`236.67px`) truncates its placeholder (`"Search key, title, or #labe"`) and the `Reset` button wraps onto a second row.
- **Steps to Reproduce:**
  1. Set viewport to `1366x768`.
  2. Navigate to `/issues`.
- **Expected Result:** All primary columns (including `Due Date`) fit cleanly or display an obvious scroll cue, and toolbar controls align without wrapping `Reset` awkwardly.
- **Actual Result:** `Due Date` is hidden offscreen to the right; search placeholder is clipped and `Reset` wraps below.
- **Evidence:** Browser subagent `4974c1e7` `step_47.json`, `step_85.json`, `step_47_shot_3_drawer_dark.png`.
- **Root Cause:** Fixed/minimum column widths in the Issues table total `1200px`, exceeding available width when the `256px` sidebar is expanded at `1366px`.
- **Test Status:** Confirmed

---

### QA-005: `/kanban` 5 Columns Overflow Horizontally at `1366x768`, Clipping `Resolved` and Hiding `Closed`
- **Category:** UI / Responsive
- **Severity:** High
- **Page:** `/kanban`
- **Component:** `frontend/src/pages/KanbanPage.jsx`
- **Description:** At `1366x768` with the expanded sidebar, the 5 Kanban columns (`Open`, `In Progress`, `In Review`, `Resolved`, `Closed`) overflow horizontally: `RESOLVED` is clipped mid-card (`"Implement keyboa..."`) and `CLOSED` (`1` issue) is completely offscreen.
- **Steps to Reproduce:**
  1. Set viewport to `1366x768`.
  2. Navigate to `/kanban`.
- **Expected Result:** Kanban columns adapt width cleanly (`min-w` / responsive grid or visible scroll indicator) so all 5 workflow columns are discoverable and usable.
- **Actual Result:** `RESOLVED` cards are cut mid-word and `CLOSED` column is hidden offscreen unless manually scrolled horizontally.
- **Evidence:** Browser subagent `4974c1e7` `step_50_shot_2_kanban_dark.png`.
- **Root Cause:** Fixed column `min-w` / width causes 5 columns to exceed `~1054px` main content width at `1366x768`.
- **Test Status:** Confirmed

---

## Medium Severity Issues

### QA-006: `Recent Activity` Renders `"updated undefined"` for `COMMENT_EDITED` and `COMMENT_DELETED`
- **Category:** Functional / Frontend
- **Severity:** Medium
- **Page:** `/` (Dashboard), `/projects/:projectId` (Project Details)
- **Component:** `frontend/src/pages/DashboardPage.jsx`, `frontend/src/pages/ProjectDetailPage.jsx`
- **Description:** When a comment is edited (`COMMENT_EDITED`) or deleted (`COMMENT_DELETED`), `ActivityLog.fieldName` is `null`. The Recent Activity formatter only checks `CREATED` and `COMMENTED`, falling through to `` `updated ${log.fieldName?.toLowerCase()} on` `` and rendering `"Sakthi Ganesh updated undefined on CORE-106"`.
- **Steps to Reproduce:**
  1. Edit or delete a comment on an issue (e.g., `CORE-106`).
  2. View `Recent Activity` on `/` or `/projects/:id`.
- **Expected Result:** Displays `"edited a comment on CORE-106"` / `"deleted a comment on CORE-106"`.
- **Actual Result:** Displays `"Sakthi Ganesh updated undefined on CORE-106"`.
- **Evidence:** Screenshot `step_35_shot_1.png`; API check `DATA-02` (`COMMENT_DELETED:null`, `COMMENT_EDITED:null`).
- **Root Cause:** Missing action branches for `COMMENT_EDITED` and `COMMENT_DELETED` in Recent Activity rendering.
- **Test Status:** Confirmed

---

### QA-007: Byro AI How-To Response Leaks Raw Markdown `---` and Internal Guide Metadata
- **Category:** Functional / AI UX
- **Severity:** Medium
- **Page:** Global (Byro AI Assistant Widget)
- **Component:** `frontend/src/components/ai/AIAssistantWidget.jsx` / `ChatMarkdown.jsx` / `backend/src/ai/aiService.js`
- **Description:** Asking Byro a how-to question (e.g., `"How can I create an issue?"`) renders literal `---` horizontal rule syntax as raw text and exposes internal guide metadata (`> Guide: *How to Create an Issue* (ID: create-issue)`).
- **Steps to Reproduce:**
  1. Open Byro AI Assistant.
  2. Ask `"How can I create an issue?"`.
- **Expected Result:** Clean conversational instructions followed by `"Would you like me to guide you through it?"` and the interactive guide card, without raw `---` or internal IDs.
- **Actual Result:** Raw `---` and `> Guide: *How to Create an Issue* (ID: create-issue)` appear in the chat bubble.
- **Evidence:** Browser subagent `4974c1e7` Byro AI audit step.
- **Root Cause:** `ChatMarkdown` does not strip/render `---` rules and the assistant prompt/post-processor leaks the internal guide ID tag.
- **Test Status:** Confirmed

---

### QA-008: `Create New Issue` Modal Lacks Focus Trap & Initial Focus
- **Category:** Accessibility
- **Severity:** Medium
- **Page:** Global (`CreateIssueModal`)
- **Component:** `frontend/src/components/issues/CreateIssueModal.jsx`, `frontend/src/components/common/Modal.jsx`
- **Description:** Opening `Create New Issue` and pressing `Tab` moves keyboard focus behind the modal backdrop onto top-bar buttons (e.g., `Notifications` bell) instead of keeping focus inside the modal dialog.
- **Steps to Reproduce:**
  1. Click `New Issue` to open the modal.
  2. Press `Tab` repeatedly.
- **Expected Result:** Initial focus moves into the modal, and `Tab` / `Shift+Tab` cycles strictly within the dialog's focusable elements.
- **Actual Result:** Focus escapes behind the modal onto header controls.
- **Evidence:** Browser subagent `e24ca41c` `step_51_shot_2_focus_modal.png`.
- **Root Cause:** `Modal.jsx` lacks initial focus assignment and a keyboard focus trap.
- **Test Status:** Confirmed

---

### QA-009: Form Controls Missing Programmatic `<label for>` / `aria-label` Associations
- **Category:** Accessibility
- **Severity:** Medium
- **Page:** `CreateIssueModal`, `IssueDetailDrawer`, `/settings`
- **Component:** `CreateIssueModal.jsx`, `IssueDetailDrawer.jsx`, `SettingsPage.jsx`
- **Description:** Multiple form `<input>`, `<select>`, and `<textarea>` elements render visual `<label>` text without matching `htmlFor`/`id` attributes or `aria-label`, causing screen readers and accessibility trees to expose them as unnamed controls.
- **Steps to Reproduce:**
  1. Inspect accessibility tree on `Create New Issue` (7 controls), `IssueDetailDrawer` (`Status`, `Priority`, `Severity`, `Due:`), and `/settings` (`Workspace Name`, `Default Issue View`, `Compact Table Density`).
- **Expected Result:** Every form control has an explicit `htmlFor`/`id` pairing or `aria-label`.
- **Actual Result:** Controls appear as unnamed `combobox` / `textbox` nodes in the accessibility tree.
- **Evidence:** Browser subagent `e24ca41c` accessibility audit.
- **Root Cause:** Visual `<label>` elements omit `htmlFor` and inputs omit `id`.
- **Test Status:** Confirmed

---

### QA-010: Mobile (`390x844`) Header `+ New Issue` Button Has No Accessible Name
- **Category:** Accessibility / Responsive
- **Severity:** Medium
- **Page:** Global Header (Mobile `390x844`)
- **Component:** `frontend/src/components/layout/AppShell.jsx`
- **Description:** Below `sm` breakpoint (`390x844`), `<span className="hidden sm:inline">New Issue</span>` hides the button text, leaving an icon-only `+` button with no `aria-label` or `title`.
- **Steps to Reproduce:**
  1. Set viewport to `390x844`.
  2. Inspect the `+` button in the top header.
- **Expected Result:** Button includes `aria-label="New Issue"` so screen readers announce its purpose on mobile.
- **Actual Result:** Button renders only `<Plus />` SVG with empty accessible name.
- **Evidence:** `AppShell.jsx` lines 324–332; screenshots `step_87_shot_5_mobile_issue_drawer.png`, `step_87_shot_8_mobile_reports.png`.
- **Root Cause:** Text span is hidden on mobile without a fallback `aria-label` on the `<button>`.
- **Test Status:** Confirmed

---

### QA-011: Nested Interactive Elements Inside `SearchableSelect` Trigger
- **Category:** Accessibility
- **Severity:** Medium
- **Page:** `IssueDetailDrawer`, `/reports`, `/` (Dashboard)
- **Component:** `frontend/src/components/common/SearchableSelect.jsx`
- **Description:** The `SearchableSelect` trigger is a `<button>` that contains an inner `role="button"` clear (`X`) control, creating invalid nested interactive elements in the DOM/accessibility tree.
- **Steps to Reproduce:**
  1. Select a project on `/reports` or an assignee in `IssueDetailDrawer`.
  2. Inspect the DOM / accessibility tree of the trigger button.
- **Expected Result:** Clear control is a sibling `<button>` positioned next to the trigger inside a wrapper `<div>`, not nested inside `<button>`.
- **Actual Result:** `<span role="button">` is nested inside the `<button>` trigger.
- **Evidence:** `SearchableSelect.jsx` lines 114–166; browser subagent `e24ca41c` accessibility audit.
- **Root Cause:** Clear button is placed inside the main trigger `<button>`.
- **Test Status:** Confirmed

---

### QA-012: `Mark all read` Action Missing on `/notifications` Page
- **Category:** Functional / UX Consistency
- **Severity:** Medium
- **Page:** `/notifications`
- **Component:** `frontend/src/pages/NotificationsPage.jsx`
- **Description:** The top-header notifications bell popover provides a `Mark all read` button, but the dedicated `/notifications` page only shows `All` and `Unread` filter pills with no `Mark all read` control.
- **Steps to Reproduce:**
  1. Navigate to `/notifications` with unread notifications present.
- **Expected Result:** A `Mark all read` button is available in the `/notifications` header just like in the bell popover.
- **Actual Result:** No `Mark all read` button is rendered on `/notifications`.
- **Evidence:** Screenshots `step_59_shot_3_notifications_dark.png`, `step_59_shot_4_notifications_light.png`.
- **Root Cause:** `NotificationsPage.jsx` does not include a `Mark all read` action button.
- **Test Status:** Confirmed

---

### QA-013: Native `<select>` Height and Alignment Mismatch Against Custom Dropdowns
- **Category:** UI / Visual Consistency
- **Severity:** Medium
- **Page:** `/projects/:id/members`, `IssueDetailDrawer`, `CreateProjectModal`
- **Component:** `ProjectMembersPage.jsx`, `IssueDetailDrawer.jsx`, `CreateProjectModal.jsx`
- **Description:** Native `<select>` controls render taller (`~48px`) with top-aligned text or native OS arrow (`▾`) next to `36px–38px` vertically centered `SearchableSelect` controls and buttons, causing visible vertical misalignment.
- **Steps to Reproduce:**
  1. Open `/projects/:id/members` and compare `Search user...` vs `Project Role` `<select>` vs `Add Member` button.
  2. Open `IssueDetailDrawer` and compare `Status`/`Priority`/`Severity` `<select>` controls vs `Assignee`.
- **Expected Result:** Consistent height (`h-9` / `36px`), vertical centering, and chevron styling across adjacent controls.
- **Actual Result:** Native `<select>` controls appear taller with top-aligned text.
- **Evidence:** Screenshots `step_40_shot_3_members_dark.png`, `step_47_shot_3_drawer_dark.png`, `step_87_shot_5_mobile_issue_drawer.png`.
- **Root Cause:** Native `<select>` padding/line-height differs from custom `SearchableSelect` height classes.
- **Test Status:** Confirmed

---

### QA-014: Duplicate / Inconsistent Timezone Options (`India (IST)` vs `Asia/Kolkata (IST)`)
- **Category:** Functional / Data Consistency
- **Severity:** Medium
- **Page:** `/users` (Create User modal), `/profile`
- **Component:** `UsersPage.jsx`, `ProfilePage.jsx`
- **Description:** Timezone dropdowns list both `Asia/Kolkata (IST)` and non-IANA `India (IST)`, and existing seeded users display `"India"` in User Account Details.
- **Steps to Reproduce:**
  1. Open `/users` -> `Create User` -> inspect `Timezone` dropdown, or visit `/profile`.
- **Expected Result:** Canonical IANA timezone identifier (`Asia/Kolkata (IST)`).
- **Actual Result:** Both `Asia/Kolkata (IST)` and `India (IST)` appear in the same dropdown.
- **Evidence:** Browser subagent `4974c1e7` `/users` and `/profile` audit.
- **Root Cause:** Legacy `"India"` seed value kept alongside `Asia/Kolkata` option.
- **Test Status:** Confirmed

---

### QA-015: Large Single-Chunk Frontend Bundle (`1,049.98 kB`) & Duplicate `/reports/summary` Fetch on `/reports`
- **Category:** Performance
- **Severity:** Medium
- **Page:** Global / `/reports`
- **Component:** `frontend/vite.config.js`, `frontend/src/App.jsx`, `frontend/src/pages/ReportsPage.jsx`
- **Description:** Production build outputs a single `1,049.98 kB` (`286.38 kB` gzip) JS chunk triggering Vite's >500 kB warning because routes/charts are not code-split with `React.lazy`. Additionally, visiting `/reports` triggers `GET /api/v1/reports/summary` even though `AppContext` already fetches it during `hydrateWorkspace`.
- **Steps to Reproduce:**
  1. Run `npm run build` in `frontend/`.
  2. Observe chunk size warning (`dist/assets/index-*.js 1,049.98 kB`).
- **Expected Result:** Route-level lazy loading (`React.lazy`) to split Recharts/pages under 500 kB, and reuse cached summary when `selectedProject` is empty.
- **Actual Result:** Single `1,049.98 kB` bundle and duplicate summary fetch on `/reports`.
- **Evidence:** `vite build` output (`1,049.98 kB | gzip: 286.38 kB`); API latency check (`reports=151ms`).
- **Root Cause:** Static imports for all pages and Recharts in `App.jsx` and unconditional `useEffect` fetch in `ReportsPage.jsx`.
- **Test Status:** Confirmed

---

## Low Severity Issues

### QA-016: `/users` Table Line Wrapping & Narrow `Job Title` Input in `Edit User Details`
- **Category:** UI
- **Severity:** Low
- **Page:** `/users`
- **Component:** `frontend/src/pages/UsersPage.jsx`
- **Description:** In `/users`, `"Project Manager"` wraps onto 2 lines inside the `Application Role` `<select>`, `"Product & Delivery"` and `"Dec 8, 2026"` wrap onto 2 lines, and `Edit User Details` modal `Job Title` input truncates `"Senior Frontend Engineer"`.
- **Evidence:** Screenshot `step_59_shot_5_users_light.png`.
- **Test Status:** Confirmed

### QA-017: Header Breadcrumb Clips Mid-Letter on `/projects/:id/members` & Truncates at `768x1024`
- **Category:** UI / Responsive
- **Severity:** Low
- **Page:** `/projects/:id/members`, `/issues` (`768x1024`)
- **Component:** `frontend/src/components/layout/AppShell.jsx`
- **Description:** On `/projects/:id/members`, the breadcrumb clips mid-letter as `"CORE — Core API & Auth Gatewa"` without ellipsis and omits the `Members` segment. At `768x1024` on `/issues`, `"Workspace / Issues"` truncates to `"Workspa"`.
- **Evidence:** Screenshots `step_40_shot_3_members_dark.png`, `step_41.png`.
- **Test Status:** Confirmed

### QA-018: Label & Axis Truncation on Project Details, Dashboard Filter, and Reports Charts
- **Category:** UI
- **Severity:** Low
- **Page:** `/projects/:id`, `/`, `/reports`
- **Component:** `ProjectDetailPage.jsx`, `DashboardPage.jsx`, `ReportsPage.jsx`
- **Description:** `RESOLVED / CLOSED` card header truncates to `RESOLVED / CLO...` on `/projects/:id`; Dashboard project filter truncates `Active` badge to `A...`; Reports `Team Workload` truncates `Sakthi Ganesh` to `Sakthi` and `Weekly Resolution Trend` clips `"Dec 2"` at the right SVG margin.
- **Evidence:** Screenshots `step_35_shot_1.png`, `step_55_shot_2_reports_light.png`, `step_16_shot_1_reports_bottom_all.png`.
- **Test Status:** Confirmed

### QA-019: Dashboard `My Assigned Issues` Key Badges Wrap Across Two Lines
- **Category:** UI
- **Severity:** Low
- **Page:** `/` (Dashboard)
- **Component:** `frontend/src/pages/DashboardPage.jsx`
- **Description:** Issue keys like `PAY-301`, `CORE-103`, `CORE-102` wrap onto two lines (`PAY-\n301`) in `My Assigned Issues`.
- **Evidence:** Browser subagent `e24ca41c` screenshot `step_26.png`.
- **Root Cause:** Missing `shrink-0 whitespace-nowrap` on the issue key `<span>`.
- **Test Status:** Confirmed

### QA-020: Dark Mode `<input type="date">` Calendar Icon Blends Into Background
- **Category:** UI / Dark Mode
- **Severity:** Low
- **Page:** `IssueDetailDrawer`
- **Component:** `frontend/src/components/issues/IssueDetailDrawer.jsx`
- **Description:** In Dark Mode, the native `<input type="date">` calendar picker icon uses dark browser default styling and blends into the dark input background (`color-scheme: dark` not applied).
- **Evidence:** Screenshot `step_47_shot_3_drawer_dark.png`.
- **Test Status:** Confirmed

### QA-021: `IssueDetailDrawer` Native `<select>` Controls Lack Visible Keyboard Focus Ring
- **Category:** Accessibility
- **Severity:** Low
- **Page:** `IssueDetailDrawer`
- **Component:** `frontend/src/components/issues/IssueDetailDrawer.jsx`
- **Description:** `Status`, `Priority`, and `Severity` `<select>` controls use `focus:outline-none focus:border-[#5146E5]` without a `focus-visible:ring-*` class, making keyboard focus subtle compared to other controls.
- **Evidence:** Browser subagent `e24ca41c` `step_51_shot_1_focus_drawer.png`.
- **Test Status:** Confirmed

### QA-022: `/profile` Personal Information Card Has Excessive Empty Bottom Whitespace
- **Category:** UI
- **Severity:** Low
- **Page:** `/profile`
- **Component:** `frontend/src/pages/ProfilePage.jsx`
- **Description:** In the 2-column desktop layout, the left `Personal Information` card stretches vertically to match the taller right `Account Details` card, leaving a large empty gap below `Save Personal Info`.
- **Evidence:** Screenshot `step_72_shot_3_profile_pw_mismatch_dark.png`.
- **Test Status:** Confirmed
