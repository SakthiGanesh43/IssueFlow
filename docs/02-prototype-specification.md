# IssueFlow — Phase 0 Prototype Specification

> **Status:** Implemented (Frontend UI/UX Prototype Only — Updated with Dark Theme, Searchable Inputs, Redesigned Profile & Project-Based Team Management)  
> **Stack:** React, Vite, JavaScript, Tailwind CSS v4, React Router, Lucide React, Recharts

---

## 1. Prototype Objectives and Scope

The Phase 0 prototype demonstrates the complete IssueFlow user experience for leadership and stakeholder review using client-side state (`AppContext`) and realistic mock data (`mockData.js`).

**Included in Phase 0:**
- All 14 requested screens, modals, and drawers in both **Light** and **Dark** themes
- Client-side routing, form validation, searchable record selectors (`SearchableSelect`), multi-facet filtering, Kanban drag-and-drop + quick-move, inline issue editing, comments, activity history, notifications, and role-persona switching
- Project-scoped team membership management with confirmation dialogs

**Excluded from Phase 0 (deferred to Task 1 & Task 2):**
- Express.js backend APIs and PostgreSQL/Prisma persistence
- Real JWT/bcrypt authentication
- Backend-enforced RBAC
- Groq AI integration

---

## 2. Design Philosophy and Color Palette (Light & Dark Themes)

IssueFlow follows a clean, commercial SaaS aesthetic with balanced contrast in both Light and Dark themes. Dark mode uses deep slate-navy surfaces (`#0F172A`, `#1E293B`) rather than pure black.

| Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| Primary Brand | `#5146E5` | `#6366F1` / `#818CF8` | Primary buttons, active nav, issue keys, primary chart series |
| Secondary Accent | `#14B8A6` | `#2DD4BF` | Resolved states, completion progress bar, success toasts |
| Alert / Coral | `#F97373` | `#FB7185` | Unread notification badges, validation highlights, critical/overdue alerts |
| Canvas Background | `#F7F8FC` | `#0F172A` | Application canvas |
| Surface | `#FFFFFF` | `#1E293B` / `#0F172A` | Cards, tables, sidebar, topbar, modals, and slide-over drawer |
| Border | `#E2E8F0` | `#334155` | Card, table, input, and popover borders |
| Primary Text | `#20243A` | `#F1F5F9` | Headings, table rows, primary labels |
| Secondary Text | `#72788C` | `#94A3B8` | Subtitles, metadata, timestamps, inactive nav items |

- **Theme Toggle:** Available in the Topbar, inside the Profile dropdown, on the Login page, and under Settings -> Workspace & Appearance. Persisted to `localStorage` (`issueflow-theme`).

---

## 3. Typography and Layout

- **Font Family:** `Inter` for UI copy and headings; `JetBrains Mono` for issue keys (`CORE-101`) and project keys (`CORE`).
- **Layout Shell (`AppShell.jsx`):**
  - **Left Sidebar:** Fixed on desktop, collapsible between `256px` and `72px` (`Collapse Sidebar`), and slide-over drawer on mobile (`<1024px`). Includes a **Preview Role** switcher (`Admin` / `PM` / `Dev`) for demoing role personas.
  - **Top Navigation Bar:** Sticky `64px` header with mobile menu trigger, dynamic breadcrumbs, global issue search with live quick-jump dropdown, `+ New Issue` CTA, Light/Dark theme toggle button, notifications bell popover, and redesigned user profile dropdown.
  - **Main Content Area:** Centered `max-w-7xl` responsive container.

---

## 4. Navigation Structure

| Route | Screen | Access |
| :--- | :--- | :--- |
| `/login` | Login | Unauthenticated default |
| `/` | Main Dashboard | Sidebar -> Dashboard |
| `/projects` | Projects Listing | Sidebar -> Projects |
| `/projects/:projectId` | Project Details | Click project card |
| `/projects/:projectId/members` | Project Members | Project card / Project Details -> Members |
| `/issues` | Issues Listing | Sidebar -> Issues |
| `/kanban` | Kanban Board | Sidebar -> Kanban Board / Project Details -> Board |
| `/reports` | Reports & Analytics | Sidebar -> Reports |
| `/notifications` | Notifications | Sidebar -> Notifications / Topbar Bell |
| `/profile` | User Profile | Topbar Profile Menu -> My Profile |
| `/settings` | Settings | Sidebar -> Settings / Topbar Profile Menu |

---

## 5. Searchable Record Selectors (`SearchableSelect.jsx`)

All inputs that select existing workspace records use the reusable `SearchableSelect` component with dynamic type-to-filter search, keyboard navigation (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`), clear button, and empty-state feedback:

| Location | Record Type Selected |
| :--- | :--- |
| `CreateIssueModal.jsx` | Project selector & Project-member Assignee selector |
| `IssueDetailDrawer.jsx` | Project-member Assignee selector |
| `IssuesPage.jsx` | Project filter & Assignee filter |
| `KanbanPage.jsx` | Project filter & Assignee filter |
| `ReportsPage.jsx` | Project scope filter |
| `ProjectMembersPage.jsx` | Add Existing User to Project selector |

---

## 6. Project-Based Team & Role Management

- Each project displays **only** the users assigned to that project (`project.members`).
- `ProjectMembersPage.jsx` clearly explains the distinction between **Application Role** (`Admin`, `Project Manager`, `Developer`) and **Project Role** (`Lead`, `Member`).
- `Admin`, `Project Manager`, or project `Lead` users can search and add non-member users, change project roles, and remove members via a `ConfirmDialog` confirmation modal.
- `Developer` users (non-leads) see a read-only project roster with a clear permission notice.
- Global team-management clutter was removed from `SettingsPage.jsx` in favor of project-scoped membership.

---

## 7. Screen-by-Screen Specifications & Components

1. **Login (`LoginPage.jsx`):** Split-screen layout with theme toggle, email/password validation, and 3 one-click demo persona buttons (`Admin`, `PM`, `Developer`).
2. **Main Dashboard (`DashboardPage.jsx`):** 4 KPI summary cards, theme-adaptive Recharts Weekly Issue Velocity bar chart, Status Breakdown donut chart, My Assigned Issues list, and Recent Activity feed.
3. **Projects Listing (`ProjectsPage.jsx`):** Search input, status filter pills, responsive 2-column project cards showing key, status badge, issue counts, member avatars, and `New Project` CTA.
4. **Create Project Modal (`CreateProjectModal.jsx`):** Accessible modal with auto-suggested uppercase project key, uniqueness validation, status selector, and description validation.
5. **Project Details (`ProjectDetailPage.jsx`):** Inline project editing, completion progress bar, quick links to Members and Board, `Add Issue` CTA, and scoped project issues table.
6. **Project Members (`ProjectMembersPage.jsx`):** Project-only member roster, role-distinction info banner, searchable user selector, permission-aware controls, and `ConfirmDialog` before member removal.
7. **Issues Listing (`IssuesPage.jsx`):** Multi-facet filter bar (text search, searchable project, searchable assignee, status, priority, type, reset) and full-width responsive issue table.
8. **Create Issue Modal (`CreateIssueModal.jsx`):** Searchable project & assignee selectors, issue type, summary title, description, priority, severity, due date, and labels with validation.
9. **Issue Detail Drawer (`IssueDetailDrawer.jsx`):** Right slide-over drawer with inline status, priority, severity, and searchable assignee controls, plus tabbed **Comments** and **Activity History**.
10. **Kanban Board (`KanbanPage.jsx`):** 5 horizontal workflow columns with searchable project/assignee filters, priority filter, drag-and-drop, and one-click advance button.
11. **Reports & Analytics (`ReportsPage.jsx`):** Searchable project scope selector, 4 summary metrics, and theme-adaptive Recharts visualizations.
12. **Notifications (`NotificationsPage.jsx`):** `All` / `Unread` filter tabs, `Mark all as read`, per-item `Mark read`, and `Open Issue`.
13. **User Profile (`ProfilePage.jsx`):** Redesigned identity overview card + cleanly separated **Personal Information** form and **Account Details & Theme** panel.
14. **Settings (`SettingsPage.jsx`):** **Workspace & Appearance** (workspace name, Light/Dark mode cards, default view, compact density, project-based team callout) and **Notifications** tabs.

---

## 8. Common Reusable Components

- `Badge.jsx`, `Avatar.jsx`, `Modal.jsx`, `ConfirmDialog.jsx`, `SearchableSelect.jsx`, `EmptyState.jsx`, `ToastContainer.jsx`.

---

## 9. Known Limitations (Phase 0)

- Issue/project data is stored in-memory (`AppContext`); refreshing the browser resets data to `mockData.js` defaults (theme preference persists in `localStorage`).
- Authentication and role switching are simulated for demo purposes; real JWT/bcrypt auth and server-side RBAC enforcement will be implemented in **Task 1**.

---

## 10. Prototype Review Checklist & Items Requiring Owner Approval

- [ ] Light and Dark themes, color palette, and contrast approved across all screens.
- [ ] Redesigned User Profile page and Topbar Profile Dropdown approved.
- [ ] `SearchableSelect` autocomplete behavior approved on all record-selection inputs.
- [ ] Project-based team management and removal confirmation dialog approved.
- [ ] Explicit approval granted to begin **Task 1 (Full-Stack Application without AI)**.
