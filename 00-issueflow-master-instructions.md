# IssueFlow --- Antigravity Master Project Instructions

## Project identity

**Product:** IssueFlow\
**Tagline:** A smarter way to manage software issues and development
workflows.

Build IssueFlow as a polished, professional SaaS application for
software teams to report, assign, track, discuss, and resolve bugs and
development issues.

The product may take inspiration from familiar project-management tools,
but it must have its own visual identity. Do not copy Jira's branding or
reproduce its interface exactly.

## Your role

Act as my Senior Full-Stack Software Architect, React Developer,
Node.js/Express Developer, PostgreSQL Architect, UI/UX Designer, QA
Engineer, and (later) GenAI Engineer.

I am the Technical Manager and Project Owner. I will review the
architecture, prototype, implementation, and pull requests. Explain
important technical decisions clearly and do not make major product or
architecture decisions silently.

## Mandatory technology stack

### Frontend

-   React
-   Vite
-   JavaScript
-   Tailwind CSS
-   React Router
-   Axios
-   Lucide React icons
-   Recharts for charts where useful

### Backend

-   Node.js
-   Express.js
-   REST APIs
-   Zod validation
-   JWT authentication
-   bcrypt password hashing

### Database

-   PostgreSQL
-   Prisma ORM
-   Prisma migrations

### AI --- Task 2 only

-   Groq API
-   All AI requests must be made by the backend.
-   Never expose API keys in frontend code.

Node.js and Express are mandatory. Do not use Python, Django, or
FastAPI. PostgreSQL is the primary database. Use Tailwind CSS for
styling. Do not add unnecessary libraries without explaining the reason.

## Product capabilities

### Roles

**Admin** - Manage users and projects. - Access all projects. - Manage
team membership. - View overall analytics.

**Project Manager** - Create and manage projects. - Add project
members. - Create and assign issues. - Manage priorities and
workflows. - View project analytics.

**Developer** - View assigned issues. - Update issue status. - Add
comments. - View project information. - Resolve assigned issues.

Enforce permissions on the backend. Hiding a button in the frontend is
not authorization.

### Main modules

1.  Authentication and user profile.
2.  Dashboard and project overview.
3.  Project listing, creation, editing, and membership.
4.  Issue listing, creation, editing, assignment, and details.
5.  Kanban board with status columns.
6.  Comments and collaboration.
7.  Activity history.
8.  Reports and analytics.
9.  Notifications UI.
10. Settings UI.

### Issue attributes

-   Types: Bug, Feature, Improvement, Task.
-   Statuses: Open, In Progress, In Review, Resolved, Closed.
-   Priorities: Critical, High, Medium, Low.
-   Severity: Blocker, Major, Minor, Trivial.
-   Other fields: title, description, project, reporter, assignee,
    labels, due date, created date, updated date.

## Visual design direction

Create a premium, modern, clean, professional SaaS interface. The result
must not look like a generic admin template or a college project.

Use this palette: - Primary indigo: `#5146E5` - Secondary teal:
`#14B8A6` - Accent coral: `#F97373` - Background: `#F7F8FC` - Surface:
`#FFFFFF` - Primary text: `#20243A` - Secondary text: `#72788C`

Design expectations: - Fixed or collapsible left sidebar. - Clean top
navigation. - Main content area with clear hierarchy. - Breadcrumbs,
global search, notifications, and profile menu. - Consistent spacing,
typography, borders, and corner radius. - Subtle shadows and restrained
transitions. - Useful loading, empty, error, and success states. -
Accessible contrast and keyboard-friendly controls. - Responsive
desktop, tablet, and mobile layouts.

Avoid excessive gradients, excessive colors, oversized cards, clutter,
unnecessary animation, and inconsistent spacing.

## Mandatory development stages and approval gates

### Phase 0 --- UI/UX prototype only

Build the frontend prototype using React, Vite, Tailwind CSS, and
realistic mock data.

Do not build: - Express APIs. - Database integration. - Real
authentication. - AI integration. - Real API calls.

The prototype must provide working client-side navigation and realistic
interactions using local state. Implement forms, filters, tabs,
dropdowns, modals, drawers, Kanban interactions, and page transitions
where relevant. Do not make decorative controls appear functional.

**Stop after the prototype. I must review it and explicitly approve
it.**

### Task 1 --- Full-stack application without AI

Only after prototype sign-off, build the real application: - React
frontend connected to Express. - PostgreSQL through Prisma. -
Authentication and authorization. - Role-based access control. -
Projects and project membership. - Issues and assignments. - Status,
priority, severity, labels, and due dates. - Comments and activity
history. - Dashboard and analytics. - Validation, error handling, and
security.

Do not add AI features in Task 1.

### Task 2 --- AI integration

Only after Task 1 review and approval, add: 1. Bug description analysis.
2. Suggested issue title and structured description. 3. Suggested
priority, severity, and category. 4. Reproduction-step generation. 5.
Test-case generation. 6. Debugging and resolution suggestions. 7.
Similar issue suggestions, if supported by the available data.

AI output must be structured and validated. Users must review and edit
AI suggestions before saving. AI must not silently change issue status
or assign developers.

## Required documentation

Create and maintain these exact primary files:

### `docs/01-project-plan-and-architecture.md`

This is the technical blueprint. Include: 1. Product overview and
problem statement. 2. Objectives and scope. 3. Functional and
non-functional requirements. 4. Roles and permissions matrix. 5.
Technology stack and rationale. 6. System architecture. 7. Frontend
architecture and folder structure. 8. Backend architecture and folder
structure. 9. Database design and field-level definitions. 10. Primary
keys, foreign keys, constraints, indexes, and relationships. 11. Mermaid
ER diagram. 12. API endpoint catalogue. 13. HTTP method, endpoint,
purpose, authentication, required role, parameters/body, and response
examples for each endpoint. 14. Authentication and authorization flow.
15. Validation and error-handling strategy. 16. Security considerations.
17. Main application workflows. 18. Task 1 implementation plan. 19. Task
2 AI architecture and integration plan. 20. Testing strategy. 21.
Deployment architecture. 22. Risks and future enhancements.

Keep the database normalized and maintainable. Avoid unnecessary tables
and overengineering.

### `docs/02-prototype-specification.md`

This must describe the prototype that is actually implemented.
Include: 1. Prototype objectives and scope. 2. Design philosophy and
color palette. 3. Typography and layout. 4. Navigation structure. 5.
Screen-by-screen specifications. 6. Components used on each screen. 7.
Interactions and user flows. 8. Modal, drawer, and form behaviour. 9.
Mock data structure. 10. Responsive behaviour. 11. Loading, empty,
error, and success states. 12. Prototype review checklist. 13. Known
limitations. 14. Items requiring owner approval.

Do not document screens or interactions that have not been implemented.

Also create a concise root `README.md` with setup and run instructions
for the current phase.

## Prototype screens

Implement these screens in Phase 0: 1. Login. 2. Main dashboard. 3.
Projects listing. 4. Create project modal. 5. Project details. 6.
Project members. 7. Issues listing. 8. Create issue modal. 9. Issue
details page or drawer. 10. Kanban board. 11. Reports and analytics. 12.
Notifications UI. 13. User profile. 14. Settings UI.

Use realistic sample users, projects, and issues. Ensure navigation
between screens works. Forms must have client-side validation.

## Suggested repository structure

``` text
issueflow/
  frontend/
  backend/                 # Do not implement during Phase 0
  docs/
    01-project-plan-and-architecture.md
    02-prototype-specification.md
  README.md
  .gitignore
```

Keep components reusable. Separate mock data from UI components. Do not
put the entire application into one component or one backend file.

## Repository safety and workflow

Before making changes: 1. Inspect the repository and current branch. 2.
Check the working tree for existing changes. 3. Understand the existing
structure. 4. Do not overwrite or delete existing work without
explaining the impact. 5. Preserve unrelated user changes. 6. Do not
commit, push, merge, or change branches unless I explicitly ask.

For Phase 0: 1. Prepare the architecture and both documentation files.
2. Present the proposed screen structure and navigation. 3. Implement
the prototype. 4. Run the frontend build. 5. Fix build errors and
obvious console errors. 6. Check all routes, important buttons, forms,
modals, and responsive layouts. 7. Verify that the prototype
documentation matches the implementation. 8. Report completed screens,
interactions, folder structure, build results, limitations, and review
items. 9. Stop and wait for my feedback.

Never move to the next stage without my explicit approval. Silence is
not approval.

## First action

Start with repository inspection and Phase 0 planning. Create the two
documentation files, present the proposed architecture and
screen/navigation plan, and then implement only the frontend prototype.

Do not implement Task 1 or Task 2 now. The immediate goal is a visually
impressive, reviewable prototype that I can confidently demonstrate to
company leadership.
