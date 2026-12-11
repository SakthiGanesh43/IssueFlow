# IssueFlow – Application Discovery & Coverage Matrix

**Audit Date:** 2026-12-09  
**Discovered Routes:** 12 routes (`/login`, `/change-password`, `/`, `/projects`, `/projects/:projectId`, `/projects/:projectId/members`, `/issues`, `/kanban`, `/reports`, `/notifications`, `/users`, `/profile`, `/settings`) + Global Modals/Drawers/Byro Widget.

---

## 1. Route & Module Coverage Checklist

| Page / Module | Route | Purpose | Roles with Access | Key Actions & Controls Audited | Testing Status |
|---|---|---|---|---|---|
| **Login** | `/login` | User authentication | Public | Email/password validation, Eye/EyeOff toggle, invalid login, rate-limit behavior | **Tested** |
| **Mandatory Password Change** | `/change-password` | First-login forced password reset | Authenticated (`mustChangePassword: true`) | Enforced via backend `403 PASSWORD_CHANGE_REQUIRED` & React route guard *(verified via backend integration; UI route inspected)* | **Partially Tested** (Backend verified; UI not triggered on seeded accounts) |
| **Dashboard** | `/` | Workspace KPIs, charts, assigned work, activity | Admin, PM, Developer | Project filter, 4 clickable KPIs, Weekly Velocity, Status Breakdown, My Assigned Issues, Role-aware Recent Activity, Open Kanban link | **Tested** |
| **Projects** | `/projects` | Project listing & creation | Admin, PM, Developer (scoped) | Search, Status & Manager multi-select filters, Progress bars & counts, New Project modal (Admin only) | **Tested** |
| **Project Details** | `/projects/:projectId` | Single project overview & issue table | Admin, assigned PM & Members | Breadcrumb, clickable summary cards, multi-select filters, issue table, Edit Project (Admin/PM only), Byro Project Insights | **Tested** |
| **Project Members** | `/projects/:projectId/members` | Manage project-specific team & roles | Admin, PM, Lead, Members (read) | Member listing, Searchable user add, Project Role selector (`Project Manager`, `Lead`, `Developer`), role badges | **Tested** |
| **Issues** | `/issues` | Full issue listing, inline edits, details | Admin, PM, Developer (scoped) | Search, 5 multi-select filters, Reset, Refresh, inline Status/Priority/Assignee, IssueDetailDrawer, Byro Issue Summary, Comments | **Tested** |
| **Kanban Board** | `/kanban` | Workflow board & card movement | Admin, PM, Developer (scoped) | Kanban search (Light/Dark focus), multi-select filters, 5 status columns, quick-move arrows | **Tested** (Quick-move & layout tested; pointer drag-and-drop not simulated) |
| **Reports & Analytics** | `/reports` | Priority, workload, velocity & type charts | Admin, PM, Developer (scoped) | Project filter, Byro Report Explanation, 4 KPIs, 4 charts (`Issues by Priority`, `Team Workload`, `Weekly Resolution Trend`, `Issue Types & Status Matrix`) | **Tested** |
| **Notifications** | `/notifications` + Bell Popover | User notifications inbox | Admin, PM, Developer | Header bell popover (`Mark all read`), `/notifications` page, `All` / `Unread` filter tabs | **Tested** |
| **User Management** | `/users` | Admin user provisioning & editing | Admin only | Search, Role filter pills, Create User modal + validation, Edit User modal, User Account Details modal, Activate/Deactivate | **Tested** (Validation & modals tested; Create transfer animation UI not live-triggered to avoid modifying user table) |
| **Profile** | `/profile` | Personal details & password update | Admin, PM, Developer | Personal Info form, Account Details, Theme toggle, Security & Change Password validation | **Tested** |
| **Settings** | `/settings` | Workspace & notification preferences | Admin, PM, Developer | Workspace Name, Theme Appearance, Default Issue View, Compact Table Density, Save Preferences, Notifications tab | **Tested** |
| **Byro AI Assistant** | Global Floating Widget | Natural-language Q&A, chat issue draft, visual guides | Admin, PM, Developer (role-aware) | Welcome screen, DB-grounded project/issue query, How-To explanation + guide trigger | **Tested** (Visual tour step-by-step Next/Prev/Skip not clicked through in full) |

---

## 2. User Roles Audited

| Role | Demo Account | Projects Visible | Key Verified Permissions |
|---|---|---|---|
| **Admin** | `sakthiganesh@gmail.com` | All 3 (`WEB`, `PAY`, `CORE`) | Full user creation/editing, project creation/editing, member management, all issues & reports |
| **Project Manager** | `nivas@gmail.com` | Assigned 2 (`WEB`, `CORE`) | `Users` nav hidden & `/users` blocked; `New Project` hidden (`403`); `Edit Project` allowed on assigned projects |
| **Developer** | `venkatesh@gmail.com` | Assigned 2 (`PAY`, `CORE`) | `Users` & `New Project` hidden (`403`); `Edit Project` hidden (`403`); `WEB` inaccessible (`403`); author-only comment edit/delete (`403` on others) |

---

## 3. Untested / Partially Tested Scenarios & Reasons

1. **Kanban Pointer Drag-and-Drop**: Quick-move workflow arrows were verified in the browser; HTML5 pointer drag-and-drop between columns was not automated.
2. **User Creation Transfer Animation UI (`/users`)**: Form validation and modal rendering were tested, while actual submission via UI was skipped to avoid creating/mutating user accounts in the shared dev database (backend `POST /users` & `mustChangePassword` flow was verified separately in isolated tests).
3. **First-Login `/change-password` UI Page**: Backend enforcement (`403 PASSWORD_CHANGE_REQUIRED`) was verified via API; live UI login with a `mustChangePassword: true` account was not triggered on seeded accounts to preserve their credentials.
4. **Empty State UI with 0-Project/0-Issue Account**: Verified code-level empty-state fallback components and reports parity with 17 real DB issues; no empty test user was permanently created in the browser.
5. **Byro Guided Tour Overlay (`Next` / `Previous` / `Skip` / `Finish`)**: Triggered How-To guide suggestion in Byro; full multi-page spotlight tour progression was not stepped through.
