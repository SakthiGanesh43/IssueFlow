# IssueFlow — Complete Application Documentation & User Guide

**Document Title:** IssueFlow Application Documentation and User Guide  
**Application Name:** IssueFlow (Workspace Edition)  
**Version:** 1.0 (Hosted Preview Release)  
**Date:** December 15, 2026  
**Prepared For:** End Users, Project Managers, Developers, Administrators, and Stakeholders  
**Application URL:** `https://issue-flow-three.vercel.app/`  
**Classification:** General Application User Guide (No credentials or secrets included)

---

## Document Purpose and Audience

This document is the complete **Application Documentation and User Guide** for **IssueFlow**. It is written in clear, accessible language so that anyone — including first-time users who have never used IssueFlow before — can understand the purpose of the platform, how its architecture works, what each user role can do, and how to use every feature from start to finish.

> **Accuracy Statement:** Every screen, route, button, permission rule, workflow, and limitation described in this guide reflects the actual implemented IssueFlow codebase (React frontend, Express backend, Prisma 7 schema, and PostgreSQL database). Features that are partially implemented or currently unavailable are explicitly noted.

---

## Table of Contents

1. Application Overview
2. Technology Stack and Architecture
3. User Roles
4. Role-Based Permissions
5. Authentication and Account Management
6. Complete Feature Documentation Overview
7. Dashboard and Project Management
8. Issue Management and Issue Lifecycle
9. Search and Notifications
10. Reports and Exports
11. Byro AI Assistant
12. Workspace Settings and User Management
13. File Attachments
14. Complete Application Workflows
15. Functional Requirements
16. Non-Functional Requirements
17. Hosting Architecture and Current Limitations
18. Glossary

---

## 1. Application Overview

### What is IssueFlow?
**IssueFlow** is a full-stack, AI-assisted project management and issue-tracking web application built for software engineering and product delivery teams. It unifies project tracking, issue management, Kanban workflows, project timelines, analytics reports, file attachments, real-time notifications, and an interactive AI assistant (**Byro**) in a single modern workspace.

### What Problem Does It Solve?
Software teams frequently struggle with scattered bug reports, unclear task ownership, missed deadlines, and disconnected communication channels. IssueFlow solves these challenges by providing:
- **Centralized Work Tracking:** Every project, bug, feature request, improvement, and task lives in one structured workspace with a unique issue key (such as `CORE-101`).
- **Clear Role Accountability:** Separation between workspace-wide **Application Roles** and project-specific **Project Roles** ensures the right people have the right level of control.
- **Visual Progress Visibility:** Real-time KPI cards, velocity charts, Kanban boards, and Gantt-style project timelines keep everyone aligned on delivery status.
- **Integrated Team Collaboration:** Rich-text descriptions, formatted comments with `@mentions`, file attachments, and activity logs keep discussions directly tied to the work.
- **Built-In AI Assistance (Byro):** Users can ask questions in plain English about their actual projects and issues, draft structured issues, summarize long discussions, and launch interactive visual guides across the interface.

### Who Uses IssueFlow?
- **Administrators (Admin):** Provision user accounts, create projects, assign Project Managers, and configure workspace-wide settings.
- **Project Managers (Manager):** Coordinate assigned projects, manage project team members, create and assign issues, monitor timelines, and review delivery reports.
- **Developers:** Track assigned issues, update progress through Kanban or the Issue Details panel, collaborate via comments and attachments, and monitor personal workloads.

### High-Level Workspace Flow
```text
[Admin] Creates Users & Projects -> Assigns Project Manager
   |
   v
[Project Manager] Adds Project Team Members -> Creates & Assigns Issues
   |
   v
[Developer] Works on Assigned Issues -> Updates Status -> Adds Comments & Files
   |
   v
[Entire Team] Monitors Progress via Dashboard, Timeline, Reports, Notifications & Byro AI
```

---

## 2. Technology Stack and Architecture

### Implemented Technology Stack

| Layer | Technology / Library | Role in IssueFlow |
|---|---|---|
| **Frontend Framework** | React 19 + Vite 8 | Single-Page Application (SPA) user interface and fast production bundling |
| **Styling & Icons** | Tailwind CSS v4 + Lucide React | Responsive Light & Dark theme design system (Dark Mode default) |
| **Client Routing** | React Router v7 | Client-side navigation supported by SPA rewrites (`vercel.json`) |
| **HTTP Client** | Axios | Authenticated REST API client with cold-start timeouts and safe `GET` retries |
| **Data Visualization** | Recharts | Interactive Dashboard and Reports bar, line, and donut charts |
| **Backend Server** | Node.js + Express 5 | RESTful API (`/api/v1/*`), RBAC enforcement, validation, and file serving |
| **Security & Auth** | `helmet`, `cors`, `express-rate-limit`, `bcryptjs`, `jsonwebtoken` | Security headers, origin allowlist, rate limiting, password hashing, JWT tokens |
| **Payload Validation** | Zod v4 | Schema-based input validation on backend endpoints |
| **Database** | PostgreSQL | Relational database storing users, projects, memberships, issues, comments, activity logs, notifications, attachments, and settings |
| **ORM & Adapter** | Prisma 7 (`@prisma/client`, `@prisma/adapter-pg`, `pg` Pool) | Type-safe database queries and schema migrations (`prisma7.config.ts`) |
| **AI Integration** | Groq SDK (`groq-sdk`) | Powers **Byro AI** using `openai/gpt-oss-120b` (primary) and `openai/gpt-oss-20b` (fast), called exclusively from the backend |
| **File Handling** | Multer (`diskStorage`) | Multipart file upload validation and storage (max 10 MB per file, up to 5 files per upload) |

### System Communication Architecture

```text
+-------------------+       HTTPS (SPA)        +-------------------------+
|   User Browser    | -----------------------> |  Vercel (Frontend CDN)  |
|  (Desktop/Mobile) |                          |  React 19 + Vite 8 UI   |
+-------------------+                          +-------------------------+
         |
         | HTTPS REST API (Bearer JWT + CORS)
         v
+----------------------------------------+     HTTPS (Backend Key)      +--------------------+
|  Render (Node.js + Express 5 Backend)  | ---------------------------> |  Groq AI Service   |
|  RBAC, Validation, REST Endpoints      |                              |  (Byro Assistant)  |
|  Local Disk Storage: backend/uploads/  |                              +--------------------+
+----------------------------------------+
         |
         | SSL / Prisma 7 + pg Pool
         v
+----------------------------------------+
|  Neon (Serverless PostgreSQL Database) |
|  Relational Application Data           |
+----------------------------------------+
```

---

## 3. User Roles

IssueFlow uses a two-tier role model that keeps **Application Roles** (workspace-wide authority) completely separate from **Project Roles** (responsibilities inside an individual project). Updating a member's Project Role **never** changes their Application Role.

### Application-Level Roles

1. **Admin (`ADMIN`)**
   - Holds workspace-wide visibility across all projects, issues, users, and reports.
   - Responsible for user lifecycle management (creating accounts, editing profiles/roles, activating or deactivating users).
   - Responsible for creating new projects and assigning a Project Manager to each project.
   - Responsible for managing the workspace display name in Settings.

2. **Project Manager (`PROJECT_MANAGER`)**
   - Works within **projects assigned to them** (as project owner or member).
   - Responsible for organizing project teams (adding existing users, setting project roles, removing members), maintaining project details, creating and prioritizing issues, assigning work to developers, and tracking project delivery via Timeline and Reports.
   - Cannot access User Management, create new users, create new projects, or rename the workspace.

3. **Developer (`DEVELOPER`)**
   - Works within **projects they are assigned to**.
   - Responsible for tracking and resolving assigned issues, updating status on issues assigned to them, reporting new issues when needed, collaborating through comments (`@mentions`) and file attachments, and using Byro AI for productivity.
   - Cannot manage users, create or edit project metadata, delete issues, or alter priority, severity, assignee, or schedule dates on issues (unless granted the **Lead** project role inside a specific project).

### Project-Level Roles (Within Individual Projects)

- **Project Manager:** Oversees project delivery, edits project details, manages all project members (including assigning the `Project Manager`, `Lead`, or `Developer` project role), and manages all issues in the project.
- **Lead:** Technical coordinator inside a project; can manage project issues (priority, severity, assignee, dates, status) and add/remove `Developer` or `Lead` project members, but cannot edit project metadata or assign the `Project Manager` project role.
- **Developer:** Implements assigned issues, updates status on their own assigned issues, posts comments, and uploads/manages their own attachments.

---

## 4. Role-Based Permissions

All permissions below are enforced strictly on the **Express backend API** (not merely hidden in the UI). Unauthorized API calls return `403 Forbidden`.

| Feature / Action | Admin | Project Manager | Developer |
|---|---|---|---|
| View Dashboard, Issues, Kanban, Reports, Notifications, Profile, Settings | Yes (All projects) | Yes (Assigned projects) | Yes (Assigned projects) |
| Access User Management (`/users`) | Yes | No | No |
| Create, Edit, Activate, or Deactivate Users | Yes | No | No |
| Rename Workspace in Settings | Yes | No | No |
| Save Personal Theme & Notification Preferences | Yes | Yes | Yes |
| Create New Project & Assign Project Manager | Yes | No | No |
| View Unassigned Projects or Their Issues | Yes | No | No |
| Edit Project Details (Name, Description, Status) | Yes | Yes (Assigned projects) | No |
| Add, Update Role, or Remove Project Members | Yes | Yes (Assigned projects) | Only if `Lead` in project |
| Assign `Project Manager` Project Role | Yes | Yes (Assigned projects) | No |
| Create Issue in Accessible Project | Yes | Yes | Yes |
| Update Issue Status | Yes (Any) | Yes (Project issues) | Assigned to self only (or if `Lead`) |
| Change Issue Priority, Severity, Assignee, Start/Due Dates | Yes | Yes (Project issues) | No (unless `Lead`) |
| Edit Issue Title & Description | Yes | Yes (Project issues) | Self-reported issues only (or if `Lead`) |
| Delete Issue | Yes | Yes (Project issues) | No |
| Post Comments & `@mentions` | Yes | Yes | Yes |
| Edit / Delete Comments | Own / Admin | Own comments | Own comments |
| Upload & Download Project/Issue Attachments | Yes | Yes (Project members) | Yes (Project members) |
| Delete Attachments | Yes (Any) | Yes (Project files) | Own uploads only (or if `Lead`) |
| Export Reports (CSV / PDF) & AI Report Explanations | Yes (All scope) | Yes (Assigned scope) | Yes (Assigned scope) |
| Use Byro AI (Chat, Issue Drafts, Summaries, Visual Guides) | Yes (All guides) | Yes (Role-scoped guides) | Yes (Role-scoped guides) |

---

## 5. Authentication and Account Management

### Signing In
1. Open the IssueFlow application URL (`https://issue-flow-three.vercel.app/`). Unauthenticated visitors are automatically directed to `/login`.
2. Enter your registered work email address and password (minimum 6 characters).
   - Click the **Eye / EyeOff** icon inside the password field at any time to reveal or mask your password without submitting the form.
3. Click **Sign In**.
   - An animated sign-in overlay appears while credentials are verified via `POST /api/v1/auth/login`.
   - On the hosted free tier, if the backend was asleep and sign-in takes longer than 5 seconds, the overlay updates to inform you that the server is waking up.
4. **Invalid or Inactive Accounts:** Entering incorrect credentials or attempting to log in with a deactivated account returns `Invalid email or password` directly on the login form.

### Account Provisioning & Temporary Passwords
- IssueFlow does **not** have public self-registration. All user accounts are created by an **Admin** inside **Users** (`/users`).
- When an Admin creates a new account with an initial temporary password, the backend marks the account with `mustChangePassword: true`.
- **First-Login Password Setup:** On the new user's very first sign-in, IssueFlow automatically routes them to `/change-password` and requires them to set a personal password (minimum 8 characters, different from the temporary password) before entering the workspace.

### Session Handling & Signing Out
- Upon successful login, IssueFlow stores a signed JWT (`issueflow-token`) in browser `localStorage` and attaches it to every API request as `Authorization: Bearer <token>`.
- When refreshing the browser, IssueFlow validates the session via `GET /api/v1/auth/me`. Genuine expired or invalid tokens (`401`/`403`) sign the user out cleanly; temporary network interruptions preserve the token so users are not unexpectedly logged out.
- **To Sign Out:** Click your profile avatar in the top-right header and select **Sign Out**. A sign-out overlay confirms session cleanup and returns you to `/login`.

### Restricted Page Access
- Unauthenticated requests to any internal URL redirect automatically to `/login`.
- Non-Admin users navigating to `/users` see an access-restricted state, and direct API calls to admin endpoints are blocked with `403 Forbidden`.

---

## 6. Complete Feature Documentation Overview

IssueFlow is organized around a fixed left **Sidebar** (with collapsible desktop toggle and mobile slide-out drawer), a sticky **Top Header** (breadcrumbs, global issue search, **New Issue** button, Light/Dark theme toggle, Notification Bell, and Profile menu), and the floating **Byro AI** button in the bottom-right corner.

| Navigation Item | Route | Primary Purpose |
|---|---|---|
| **Dashboard** | `/` | Real-time workspace KPIs, charts, assigned issues, and recent activity |
| **Projects** | `/projects` | Project cards with live progress, Project Details, Timeline, Files, and Members |
| **Issues** | `/issues` | Filterable, read-only issue table with slide-over Issue Details editing panel |
| **Kanban Board** | `/kanban` | Visual 5-column workflow board with drag-and-drop and quick-move controls |
| **Reports** | `/reports` | Filterable delivery analytics charts, AI explanations, and CSV/PDF exports |
| **Notifications** | `/notifications` | Full inbox of assignments, `@mentions`, comments, and status updates |
| **Users** *(Admin only)* | `/users` | User provisioning, editing, role assignment, and activation/deactivation |
| **Profile** | `/profile` | Personal details, role overview, and password change |
| **Settings** | `/settings` | Workspace name (Admin), Light/Dark appearance, and notification preferences |

---

## 7. Dashboard and Project Management

### Dashboard (`/`)
The Dashboard provides an at-a-glance operational pulse across your authorized projects:
- **Project Scope Dropdown (`All Projects`):** Searchable dropdown in the Dashboard header. Choosing a specific project dynamically updates **all** Dashboard widgets (KPI cards, velocity chart, status donut chart, assigned issues, and recent activity) for that project only.
- **Open Kanban Board Button:** Navigates directly to `/kanban`, preserving the selected project filter.
- **4 Clickable KPI Summary Cards:**
  - **Active Issues**, **Critical / High**, **Resolved**, and **Overdue** — each displays a live count and clicks through to `/issues` pre-filtered to those exact issues.
- **Issue Activity & Velocity Chart:** Grouped bar chart comparing opened vs. resolved issues over recent date buckets. Displays a clear *"No data available"* empty state when no issues match the filter.
- **Status Breakdown Chart:** Donut chart showing issue distribution across `Open`, `In Progress`, `In Review`, `Resolved`, and `Closed`.
- **My Assigned Issues:** Quick-access list of issues assigned to the logged-in user; clicking any item opens its Issue Details side panel.
- **Recent Activity:** Live timeline of creations, field changes, and comments. Actions performed by the logged-in user naturally display **"You"** (for example, *"You commented on CORE-101"*), while teammates show their full names.

### Projects Listing (`/projects`)
- Search projects by name or key and filter by status (`Active`, `On Hold`, `Archived`).
- Each project card displays the project key, title, status badge, description preview, member count, **live progress percentage and progress bar**, and **Total / Open / Resolved** issue counts calculated directly from database records.
- **Creating a Project (Admin only):**
  1. Click **New Project**.
  2. Enter **Project Name**, **Project Key** (short uppercase identifier such as `CORE`), **Status**, and a **Rich-Text Description**.
  3. Select an **Assigned Project Manager** from the searchable dropdown.
  4. Optionally attach initial project files.
  5. Click **Create Project**.

### Project Details (`/projects/:projectId`)
Provides a complete project overview with **Copy Project Link**, **Edit Project** (Admin & assigned Project Manager), and **Manage Members** actions across four tabs:
1. **Overview Tab:**
   - Displays project status, assigned Project Manager, creation date, overall progress bar, and **7 clickable issue summary cards** (*Total*, *Open*, *In Progress*, *In Review*, *Resolved/Closed*, *Critical*, *Overdue*). Clicking any summary card filters the project's issue table below.
   - Displays the **Project Team** list (showing each member's Project Role), **Byro AI Project Insights** card, **Recent Activity** feed, and **Project Issues** table.
2. **Issues Tab:**
   - Dedicated view of the project's issues with multi-select filters and search.
3. **Timeline Tab:**
   - Interactive horizontal Gantt-style roadmap showing issue key, title, assignee, and status on the left, paired with horizontal duration bars on the right based on each issue's real `startDate` and `dueDate`.
   - *Implementation Note:* Issue start/due date scheduling is fully implemented; task dependencies and milestones are **not** currently implemented.
4. **Files Tab:**
   - Upload, preview, download, and delete project-level attachments.

### Project Members (`/projects/:projectId/members`)
- Displays **only** the users assigned to that specific project along with their avatar, email, and **Project Role** badge (`Project Manager`, `Lead`, or `Developer`).
- Authorized users (Admin, assigned Project Manager, or Project Lead) can:
  - Search and add existing workspace users with a chosen Project Role.
  - Update a member's Project Role directly (note: only Admins and Project Managers can assign the `Project Manager` project role).
  - Remove a member after confirmation (the last remaining member of a project cannot be removed).

---

## 8. Issue Management and Issue Lifecycle

### Issue Lifecycle
```text
[Create Issue] -> Open -> In Progress -> In Review -> Resolved -> Closed
                    ^         |             |            |
                    +---------+-------------+------------+
                    (Reopened / status adjusted via Kanban or Issue Details)
```

### Issues Table (`/issues`)
- Displays all authorized issues in a clean, **read-only** table with 8 columns: `Key`, `Summary` (including `#labels`), `Type`, `Status`, `Priority`, `Severity`, `Assignee` (avatar + name), and `Due Date` (overdue dates highlighted in red).
- Inline table dropdowns are intentionally disabled so users never accidentally modify records while browsing. **Clicking any row opens the Issue Details side panel** for full inspection and editing.
- **Toolbar:** Full-width search input (`Search by issue number or title...`), multi-select filter dropdowns (`Project`, `Assignee`, `Status`, `Priority`, `Type`), removable filter chips, and a **Reset** button.

### Creating an Issue (`New Issue`)
1. Click **New Issue** in the top header or on the Issues page.
2. Select the target **Project** (searchable dropdown).
3. Enter **Summary** and **Description** (using the rich-text editor with bold, italic, underline, lists, and links) — **or** enter a rough note and click **Generate with AI** to let Byro draft a structured title, description, type, priority, and severity for you to review and edit.
4. Choose **Type** (`Bug`, `Feature`, `Improvement`, `Task`), **Priority** (`Critical`, `High`, `Medium`, `Low`), **Severity** (`Blocker`, `Major`, `Minor`, `Trivial`), **Assignee** (project members), **Start Date**, **Due Date** (past dates are disabled in the date picker and rejected by the backend), **Labels**, and optional **File Attachments**.
5. Click **Create Issue**. IssueFlow generates the sequential key (e.g., `CORE-105`), logs the `CREATED` activity, and notifies the assignee if assigned to another user.

### Issue Details Side Panel
Clicking any issue from Dashboard, Projects, Issues, Kanban, Notifications, or Global Search opens the slide-over **Issue Details** panel:
- **Header Actions:** Issue key, **Copy Issue Link** (copies a direct shareable URL), **Summarize with AI** (Byro generates a concise summary of the issue and discussion), and **Delete Issue** (Admin & Project Managers).
- **Editable Fields (Role-Enforced):**
  - Admins, Project Managers, and Project Leads can update Status, Priority, Severity, Assignee, Start Date, Due Date, Title, and Description.
  - Developers can update Status on issues assigned to them and edit Title/Description on issues they reported.
- **Files Section:** Attach, preview, download, or delete issue-specific files.
- **Comments Tab:** Rich-text comment editor with formatting toolbar and **`@mention`** autocomplete (type `@` to pick any workspace member). Submitted comments display formatted text and styled mention chips; mentioned teammates receive clean plain-text notifications. Authors can edit or delete their own comments.
- **Activity Tab:** Complete chronological audit trail of issue creation, field changes (showing old and new values), and comments — displaying **"You"** when the logged-in user performed the action.

### Kanban Board (`/kanban`)
- Organizes issues into 5 status columns: `Open`, `In Progress`, `In Review`, `Resolved`, and `Closed`.
- Supports **drag-and-drop** between columns on desktop as well as quick-move status controls for touch and mobile devices.
- Every move updates the backend immediately so the card badge, column, Issues table, and Issue Details panel always remain in sync.
- Includes live search by issue number/title and project, assignee, and priority filters.

---

## 9. Search and Notifications

### Search Capabilities
1. **Global Header Search:** Always accessible in the sticky top bar (`Search by issue number or title...`). Typing 2 or more characters opens a quick-results dropdown; clicking any result opens its Issue Details side panel immediately from any page.
2. **Page-Level Search:** Dedicated search bars on **Issues** (`/issues`), **Kanban** (`/kanban`), **Projects** (`/projects`), and **Users** (`/users`).
3. **Searchable Select Dropdowns:** Used throughout the application whenever selecting existing records (projects, assignees, managers, or users), supporting live filtering, clear buttons, empty states, and keyboard navigation (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`).

### Notifications
- **Header Notification Bell:** Displays an unread counter badge whenever unread notifications exist.
- **Notification Panel:** Shows the 4 most recent notifications across 4 types:
  - `ASSIGNED` (an issue was assigned to you)
  - `MENTIONED` (someone tagged you with `@mention` in a comment — displayed as clean readable text, never raw HTML)
  - `COMMENTED` (new comment activity)
  - `STATUS_CHANGED` (issue status updates)
- Clicking any notification marks it as read and opens the associated issue. A **Mark all read** button clears all unread badges at once.
- **Empty State:** When you have no notifications, the panel displays a check-badged bell icon with **"You're all caught up! No recent notifications."** and hides the **View all notifications** link.
- **Notifications Inbox (`/notifications`):** Accessible via the sidebar or **View all notifications** (when notifications exist), listing all notifications with unread filtering and bulk mark-read actions.

---

## 10. Reports and Exports

Open **Reports** (`/reports`) to analyze delivery metrics across your authorized projects:
- **Filters:** Multi-select `Project`, multi-select `Assignee`, `From Date`, `To Date`, quick date range presets (`7d`, `30d`, `90d`), active filter chips, and `Clear All`.
- **Analytics Visualizations:**
  - 4 KPI cards (*Total Issues*, *Resolution Rate*, *Critical / Blocker*, *In Review*).
  - **Issues by Priority** bar chart, **Issues by Type** bar chart, **Workload by Assignee** stacked bar chart, and **Weekly Opened vs. Resolved Trend** line chart.
- **Explain with AI:** Sends the active report scope to Byro AI (`POST /api/v1/ai/reports/explain`) to produce a clear narrative summary of bottlenecks and trends.
- **CSV & PDF Exports:**
  - Click **Export CSV** to download an Excel-ready UTF-8 CSV of all currently filtered issues.
  - Click **Export PDF** to download a formatted multi-page PDF report containing applied filters, KPI summary, priority/status breakdowns, and the filtered issue list.
  - A centered viewport-level export overlay displays progress and confirms completion (auto-closing after success; remaining visible with details on error until dismissed).
- **Online Connectivity Enforcement:** Before generating any CSV or PDF export, IssueFlow checks both browser connectivity and live backend reachability (`GET /api/v1/health`). **If you are offline or the backend is unreachable, report downloads are blocked** (stale local data is never exported) and the message *"You're offline. Please reconnect to the internet to download reports."* is displayed.

---

## 11. Byro AI Assistant

**Byro** is IssueFlow's built-in AI assistant, accessible from any screen via the floating button in the bottom-right corner. Powered by Groq (`openai/gpt-oss-120b` / `openai/gpt-oss-20b`), Byro operates strictly through authenticated, permission-checked backend services — it never accesses the database directly and never exposes data outside your role.

### Implemented Byro Capabilities
1. **Conversational Workspace Q&A (Live Database Queries):**
   Ask natural-language questions about your real projects and issues, such as:
   - *"How many projects am I assigned to?"*
   - *"Which projects am I managing?"*
   - *"What are my overdue or pending issues?"*
   - *"Who is working on the CORE project?"*
   Responses are formatted cleanly with headings, bullet points, and bold highlights.
2. **Chat-Based Issue Creation:**
   Describe a bug or task naturally (e.g., *"Create a bug in CORE: the checkout button freezes on Safari"*). Byro extracts details, drafts a meaningful summary and description, asks for any missing required fields, and displays an **editable Issue Review Card**. The issue is created **only after you explicitly confirm**, and the draft clears immediately afterward to prevent duplicates.
3. **Interactive Visual Navigation Guides (16 Built-In Tours):**
   Ask any "how-to" question (for example, *"How do I create an issue?"*, *"How do I manage project members?"*, *"How do I filter reports?"*). Byro first explains the steps in chat and asks *"Would you like me to guide you through it?"*. If you agree, Byro minimizes itself and launches a live step-by-step spotlight and tooltip tour (`Next`, `Previous`, `Skip`, `Finish`), navigating to the right page automatically and restoring chat once finished. Guides are filtered by your role.
4. **Contextual In-App AI Tools:**
   - **Generate with AI** in the Create Issue modal.
   - **Summarize with AI** in the Issue Details side panel.
   - **Project Insights** in Project Details → Overview.
   - **Explain with AI** on the Reports page.

### Current Scope Note
- **Session-Only History:** Byro's chat conversation history is stored in your active browser session only and clears when you log out or reload the page.

---

## 12. Workspace Settings and User Management

### Workspace Settings (`/settings`)
- **Workspace & Appearance Tab:**
  - **Workspace Name:** Editable by **Admins only** (read-only for other roles). Updates the subtitle displayed under the IssueFlow brand in the sidebar.
  - **Theme Appearance:** Choose **Light Mode** or **Dark Mode** and click **Save Preferences**. Preferences are persisted in PostgreSQL (`PATCH /api/v1/settings`) and remain across refreshes and logins.
- **Notifications Tab:**
  - Toggle preferences for *Email Mentions*, *Email Assignments*, *Due Date Reminders*, and *Weekly Digest* (each saved to PostgreSQL).
- **Default Theme & Quick Toggle:**
  - **Dark Mode is the default theme** for all new users and sessions without a saved preference, applied before first paint so no light-mode flash occurs.
  - Users can switch themes instantly at any time using the Sun/Moon button in the top header; explicitly saved preferences are always honored.

### User Profile (`/profile`)
- View your avatar, full name, email, application role, and account details.
- Update your personal details (name, job title, department, timezone).
- Change your account password securely (with password visibility toggles).

### User Management (`/users` — Admin Only)
- View all registered users (active and inactive), search by name or email, and filter by application role or status.
- **Create New User:** Opens a **viewport-centered modal** (centered across the full browser window, including the sidebar area) to enter Name, Email, Application Role (`Admin`, `Project Manager`, or `Developer`), Job Title, Department, Timezone, and initial temporary password, complete with an animated provisioning confirmation.
- **Edit User & Activation:** Update user details, change application roles, or activate/deactivate accounts (Admins cannot deactivate their own account).

---

## 13. File Attachments

File attachments are supported at both the **Project level** (Create Project modal & Project Details → Files tab) and the **Issue level** (Create Issue modal & Issue Details → Files section).

- **Limits:** Up to **5 files per upload**, maximum **10 MB per file**.
- **Supported Formats:** Images (`PNG`, `JPG`, `JPEG`, `GIF`, `WEBP`), Documents (`PDF`, `TXT`, `CSV`, `JSON`, `MD`, `DOC`, `DOCX`, `XLS`, `XLSX`), and Archives (`ZIP`).
- **Actions:**
  - **Upload:** Drag-and-drop or select files; an inline file-transfer animation displays upload progress, backend-confirmed success, or failure with retry.
  - **Preview & Download:** Images and PDFs can be previewed inline; all supported files can be downloaded by authorized project members.
  - **Delete:** Permitted for Admins, Project Managers/Leads of the project, and the user who uploaded the file.

---

## 14. Complete Application Workflows

### Workflow 1: Admin Sets Up Team & Launches a Project
```text
[Admin Sign-In] -> [/users: Create User] -> [Temp Password Assigned]
       |
       v
[/projects: New Project] -> [Name, Key, Description, Assign Project Manager] -> [Project Live]
```
1. An **Admin** signs in and opens **Users** (`/users`).
2. Clicks **Create User**, provisions a Project Manager or Developer with a temporary password, and shares credentials privately.
3. Opens **Projects** (`/projects`), clicks **New Project**, fills in project details, assigns the **Project Manager**, optionally attaches reference files, and clicks **Create Project**.

### Workflow 2: New User Onboarding (First Login)
1. The new user opens IssueFlow and signs in with their email and temporary password.
2. IssueFlow automatically redirects them to `/change-password`.
3. The user enters the temporary password and sets a personal password (8+ characters).
4. IssueFlow unlocks the workspace and navigates to the Dashboard.

### Workflow 3: Project Manager Builds Team & Assigns Issues
1. The **Project Manager** signs in and opens their assigned project under **Projects** (`/projects`).
2. Clicks **Manage Members** -> searches for existing workspace users -> adds Developers with Project Role `Developer` (or `Lead`).
3. Clicks **New Issue**, enters issue details (or uses **Generate with AI**), assigns a Developer, sets Priority, Severity, Start Date, and Due Date, and submits.
4. The assigned Developer receives an immediate in-app `ASSIGNED` notification.

### Workflow 4: Developer Executes Work & Collaborates
```text
[Developer Sign-In] -> [Dashboard / Kanban / Issues] -> [Open Issue Details]
       |
       v
[Move Status: Open -> In Progress -> In Review -> Resolved]
       |
       v
[Add Rich-Text Comment with @mention + Attach Files] -> [Team Notified & Activity Logged]
```
1. The **Developer** reviews their work under **Dashboard → My Assigned Issues**, **Issues** (`/issues`), or **Kanban** (`/kanban`).
2. Drags an assigned issue card across Kanban columns (or opens the Issue Details side panel) to update its status as work progresses.
3. Posts a formatted comment with `@<teammate>` to ask questions or request review, and uploads screenshots or documents in the **Files** section.
4. Recent Activity updates automatically, showing **"You commented on ..."** for the logged-in user and sending a readable notification to the mentioned teammate.

### Workflow 5: Monitoring Delivery, Exporting Reports & Using Byro
1. Managers and Admins review **Dashboard** KPIs (filtering by project), inspect **Project Details → Overview & Timeline**, and check **Byro Project Insights**.
2. Open **Reports** (`/reports`), apply Project/Assignee/Date filters, review charts or click **Explain with AI**, and download **CSV** or **PDF** reports (while online).
3. Any user can open **Byro** to query their live workload, draft new issues through conversation, or follow an interactive visual guide to learn any workflow.

---

## 15. Functional Requirements

| Req ID | Feature Name | Description | Authorized Roles | Expected System Behaviour |
|---|---|---|---|---|
| **FR-01** | Authentication & Session Management | Login, JWT verification, logout, and mandatory first-login password change | All Users | Issues signed JWT on valid credentials; enforces `/change-password` when `mustChangePassword` is true |
| **FR-02** | Role-Based Access Control | Separate Application Roles and Project Roles enforced on backend APIs | All (Backend Enforced) | Rejects unauthorized access with `403 Forbidden`; isolates non-Admin data to assigned projects |
| **FR-03** | User Management | List, search, create, edit, activate, and deactivate user accounts | Admin Only | Viewport-centered creation modal; blocks self-deactivation; hashes passwords with `bcryptjs` |
| **FR-04** | Project Management | Create, browse, filter, edit projects, calculate live progress, and manage project members | Admin (Create); Admin/PM (Edit/Members); Members (View) | Progress computed dynamically from PostgreSQL issues; membership isolated per project |
| **FR-05** | Project Timeline | Horizontal Gantt-style schedule view inside Project Details | Project Members & Admin | Plots issue duration bars from real `startDate` and `dueDate` fields |
| **FR-06** | Issue Management & Kanban | Create, view, search, filter, edit via side panel, delete issues, and move across Kanban columns | Members (Create/View); Role-scoped Edit; Admin/PM (Delete) | Read-only Issues table; blocks past due dates; keeps status consistent across all views |
| **FR-07** | Comments & Activity Logs | Rich-text comments with `@mentions`, edit/delete own comments, and activity timelines | Project Members & Admin | Mention notifications strip HTML to clean text; own activity renders actor as **"You"** |
| **FR-08** | Search | Global header issue search, page search bars, and searchable select dropdowns | All Authenticated Users | Full placeholder visible across breakpoints; global search opens issue details directly |
| **FR-09** | Notifications | Header bell popover and `/notifications` inbox with read/unread tracking | All Authenticated Users | Displays *"You're all caught up! No recent notifications."* and hides *View all* when empty |
| **FR-10** | Reports & Exports | Multi-filter analytics charts, AI explanation, and CSV/PDF exports | All Authenticated Users (Role-scoped) | Exports succeed online; blocked offline via live connectivity check with clear message |
| **FR-11** | Byro AI Assistant | Live DB Q&A, chat issue drafting, form AI draft, summaries, insights, and 16 visual guides | All Authenticated Users (Role-filtered) | Respects RBAC; requires explicit confirmation before creating issues; minimizes during tours |
| **FR-12** | File Attachments | Upload, preview, download, and delete attachments on projects and issues | Project Members & Admin | Max 5 files / 10 MB each; safe extension allowlist; delete restricted to Admin/PM/Lead/uploader |
| **FR-13** | Workspace Settings & Theme | Workspace name (Admin), Light/Dark mode (Dark default), and notification toggles | All Users (Personal); Admin (Workspace Name) | Persisted in PostgreSQL; Dark Mode applied pre-paint with zero light flash |

---

## 16. Non-Functional Requirements

| Category | Implemented Behaviour & Characteristics |
|---|---|
| **Security** | `bcryptjs` password hashing (cost 10), JWT bearer auth, `helmet` security headers, strict `CORS_ORIGIN` allowlist, Zod request validation, and Express rate limiting (`/api/v1/auth`: 100/15m; `/api/v1/ai`: 40/15m). |
| **Data Isolation** | All non-Admin queries (projects, issues, reports, notifications, attachments, and Byro AI tools) filter strictly by PostgreSQL project membership. |
| **Resilience & Timeouts** | Axios configures a 65s default timeout (75s for AI and file uploads), safe automatic retries (max 2) strictly for idempotent `GET`/`HEAD` requests, and a silent `/api/v1/health` warm-up on Login mount. |
| **Usability & Accessibility** | Keyboard-accessible searchable selects, `Escape` modal dismissal, password visibility toggles, readable Light/Dark contrast, and clear inline validation messages. |
| **Responsive Design** | Adapts cleanly across desktop (`1920x1080`), laptop (`1366x768`), tablet (`768x1024`), and mobile (`390x844`) with collapsible sidebar, mobile drawer, and touch-friendly Kanban controls. |
| **Error Handling** | Unified backend error handler returning structured JSON (`{ success: false, error: { code, message, details } }`); frontend distinguishes authentication, validation, and offline/network errors cleanly. |
| **Database Reliability** | Hosted PostgreSQL with Prisma 7 schema migrations (`prisma migrate deploy`), using pooled `DATABASE_URL` for runtime queries and direct `DIRECT_URL` for migrations. |

---

## 17. Hosting Architecture and Current Limitations

> **Hosting Notice:** The currently deployed IssueFlow instance (`https://issue-flow-three.vercel.app/`) runs on a **free-tier preview stack** intended for evaluation and demonstration rather than high-availability production traffic.

| Layer | Service | Current Behaviour & Limitations |
|---|---|---|
| **Frontend** | Vercel (Free Hobby) | Global HTTPS CDN; 100 GB/month bandwidth; SPA routing handled via `frontend/vercel.json`. |
| **Backend** | Render (Free Web Service) | Spins down after ~15 minutes of inactivity; the first request after idle takes **30–50 seconds** to wake up (cold start); 512 MB RAM; 750 free hours/month. |
| **Database** | Neon (Free Serverless PostgreSQL) | 0.5 GB storage; auto-suspends after ~5 minutes idle (~1–2s wake-up). |
| **File Storage** | Render Ephemeral Local Disk (`backend/uploads/`) | **Temporary storage:** Uploaded project/issue files work normally while the server is active, but are erased whenever Render sleeps, restarts, or redeploys (older attachment links will return `404`). |
| **AI Service** | Groq (Free Tier) | Subject to Groq free-tier token/request rate limits; Byro chat history is session-only (not stored in PostgreSQL). |

### Implemented vs. Currently Unavailable Features
- **Implemented:** Full RBAC, User Provisioning, Project Management & Members, Project Timeline (`startDate`/`dueDate` bars), Read-Only Issues Table, Slide-Over Issue Editing, Kanban Drag-and-Drop, Rich-Text Comments with `@mentions`, Activity Feeds, Global & Local Search, In-App Notifications, Reports & Online-Verified CSV/PDF Exports, Byro AI (Chat, Drafts, Summaries, Insights, 16 Visual Guides), Dark Mode Default, Persistent Settings, and Local-Disk Attachments.
- **Not Currently Implemented:**
  - Issue dependencies and project milestones on the Timeline tab.
  - Persistent cloud object storage (such as S3 or R2) for long-term attachment retention across server restarts.
  - Outbound SMTP email delivery (notification preferences are persisted in PostgreSQL, while active notifications are delivered in-app).
  - Persistent database storage for Byro AI conversation history across sessions.
  - Public self-signup or automated email password-reset links (accounts are Admin-provisioned).

---

## 18. Glossary

- **Application Role:** Workspace-wide access level assigned to a user account (`Admin`, `Project Manager`, or `Developer`).
- **Project Role:** Role assigned to a user within a specific project (`Project Manager`, `Lead`, or `Developer`). Independent of Application Role.
- **Byro:** IssueFlow's built-in Groq-powered AI assistant providing live data Q&A, issue drafting, summaries, insights, and interactive visual tours.
- **Cold Start:** Initial wake-up delay (typically 30–50 seconds) when Render's Free backend receives a request after ~15 minutes of inactivity.
- **Ephemeral Filesystem:** Temporary disk storage on Render Free that resets whenever the backend container sleeps, restarts, or redeploys.
- **Issue Key:** Unique sequential identifier assigned to each issue within a project (for example, `CORE-101`, `WEB-102`).
- **JWT (JSON Web Token):** Signed bearer token issued upon login to authenticate subsequent API requests.
- **Kanban Board:** Visual workflow board organizing issues into status columns (`Open`, `In Progress`, `In Review`, `Resolved`, `Closed`).
- **KPI (Key Performance Indicator):** High-level summary metric shown on Dashboard and Project Details cards (e.g., Active Issues, Overdue, Resolution Rate).
- **RBAC (Role-Based Access Control):** Backend authorization rules governing what data and actions each user role is permitted to access.
- **SPA (Single-Page Application):** Web application architecture (React + Vite) that updates views dynamically without full browser page reloads.
