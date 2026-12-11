# IssueFlow — Task 2: AI Feature Implementation Plan

> **Status:** Proposed Plan — Awaiting Project Owner Sign-Off  
> **Scope:** Task 2 AI Integration (Groq API, Express.js Backend, PostgreSQL/Prisma, React Frontend)  
> **Constraint:** Zero Task 2 code will be implemented until explicit phase-by-phase approval is granted.

---

## 1. Existing Codebase Review Summary

### 1.1 Current Architecture
- **Backend (`backend/`):** Node.js (CommonJS), Express 5 (`express@^5.3.0`), Prisma 7 (`@prisma/client@^7.10.1` with `@prisma/adapter-pg` & `pg`), Zod v4 (`zod@^4.6.7`), JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`.
- **Database (PostgreSQL):** Normalized tables `users`, `projects`, `project_members`, `issues`, `labels`, `issue_labels`, `comments`, `activity_logs`, `notifications`, `workspace_settings`.
  - Application roles: `ADMIN`, `PROJECT_MANAGER`, `DEVELOPER`.
  - Project roles: `PROJECT_MANAGER`, `LEAD`, `DEVELOPER`.
- **Frontend (`frontend/`):** React 19, Vite 8, Tailwind CSS v4 (Light & Dark themes), React Router v7, Axios (`src/services/api.js`), Lucide React, Recharts, centralized `AppContext.jsx`.
- **Existing UI Integration Points:**
  - `AppShell.jsx` -> Global floating AI Assistant & Guided Navigation overlay
  - `CreateIssueModal.jsx` -> "Generate with AI" draft assistant
  - `IssueDetailDrawer.jsx` -> AI Issue Summary section
  - `ProjectDetailPage.jsx` -> AI Project Insights panel
  - `ReportsPage.jsx` -> AI Report Explanation panel

### 1.2 Technical Limitations & Risks Identified
1. **No Groq SDK / HTTP client yet:** Backend needs `groq-sdk` (or native `fetch` to Groq OpenAI-compatible REST API) and `GROQ_API_KEY` in `backend/.env` (never in `frontend/`).
2. **RBAC Enforcement:** AI tools must never query Prisma raw without scoping by `req.user.id` and `req.user.role` (matching `projects.routes.js` & `issues.routes.js` authorization rules).
3. **Hallucination / Invalid JSON:** LLM outputs must be constrained via Groq `response_format: { type: "json_object" }` / tool calling and strictly validated with Zod schemas on the backend before returning to React.
4. **Rate Limiting & Cost Control:** `/api/v1/ai/*` requires dedicated `express-rate-limit` middleware and payload size/token limits.
5. **No Arbitrary DOM Execution:** Interactive navigation guidance must use predefined `guideId` step sequences mapped to explicit `data-tour` attributes in React—never AI-generated JS or arbitrary CSS selectors.

---

## 2. Recommended Reusable AI Architecture

### 2.1 Backend Architecture (`backend/src/ai/`)
Instead of isolated AI endpoints with duplicated Groq calls, build a **shared, layered AI module**:

```text
backend/src/ai/
├── groqClient.js          # Singleton Groq API wrapper (timeouts, retries, model config, JSON mode)
├── promptRegistry.js      # Versioned system prompts & strict grounding rules per capability
├── contextTools.js        # Authorized Prisma data-retrieval functions (RBAC-scoped!)
├── guideRegistry.js       # Predefined interactive UI navigation guides (guideId -> steps)
├── aiSchemas.js           # Zod schemas validating all AI requests & structured LLM JSON outputs
└── aiService.js           # Orchestrator: intent routing, tool execution, response formatting
```

### 2.2 Core Reusable Backend Functions & Tools
| Function | Purpose | Authorization Scope |
| :--- | :--- | :--- |
| `retrieveUserProjectData(user, filters)` | Fetches projects, memberships, and aggregate counts for the user | `ADMIN`: all projects; `PM`/`DEV`: `members.some(userId)` |
| `retrieveIssueData(user, query)` | Fetches issues (assigned, overdue, open, by project) | Scoped to user's accessible projects |
| `answerApplicationQuestion(user, message, history)` | Intent classifier + tool-calling loop for workflow help & live DB Q&A | Uses `retrieveUserProjectData` / `retrieveIssueData` only |
| `generateNavigationGuide(guideId)` | Returns predefined, safe step-by-step UI tour metadata | Filtered by `user.role` (e.g., Admin-only guides hidden for Dev) |
| `prepareIssueDraft(user, message, history)` | Extracts/asks for Project, Type, Summary, Description, optional fields | Only lists projects the user can access |
| `generateIssueDraftFromRoughText(user, roughInput, projectId)` | Generates title, description, type, priority, severity, repro steps, expected/actual | Verifies project access |
| `generateIssueSummary(user, issueId)` | Summarizes issue metadata, comments, and activity logs | Verifies project access on `issueId` |
| `generateProjectInsights(user, projectId)` | Analyzes project metrics, bottlenecks, overdue/critical counts, workload | Verifies project access on `projectId` |
| `explainReportData(user, projectId)` | Explains current report metrics, priority/type/status mix & velocity | Scoped to authorized projects |

### 2.3 Security & Guardrails
- `GROQ_API_KEY` stored exclusively in `backend/.env`; `env.js` validates presence when AI routes are called (returning a clear `503 AI_NOT_CONFIGURED` if missing without crashing Task 1 features).
- Every `/api/v1/ai/*` route uses `authenticateJWT` + dedicated `aiLimiter` (e.g., 30 requests / 15 min per user).
- **Zero autonomous mutations:** Chat-based issue creation returns a `draft` object; the user must click **Confirm & Create Issue**, which calls the existing `POST /api/v1/issues` endpoint with full Zod + RBAC + due-date validation.
- **Fact vs. Recommendation separation:** Prompts and Zod response schemas separate `facts` (grounded in DB counts/records) from `recommendations` (AI-generated advice).

### 2.4 Suggested Groq Model Configuration
- **Primary Chat / Tool-Calling / Reasoning Model:** `openai/gpt-oss-120b` (131,072 context window; verified active on Groq `/openai/v1/models` — strong structured JSON adherence, tool calling, and analytical reasoning for Insights & Reports).
- **Fast / Lightweight Model (optional for simple form drafting):** `openai/gpt-oss-20b` (131,072 context window; verified active on Groq; configurable via `GROQ_MODEL` and `GROQ_FAST_MODEL` in `backend/.env`).
- **Temperature:** `0.2` for structured JSON, data Q&A, and drafts (minimizes hallucination); `0.3` for summaries/insights.

---

## 3. Phased Implementation Plan

### Phase A: Reusable AI Foundation & Global Assistant (Q&A + Interactive Guides)
1. **Objective:** Establish the backend `src/ai/` foundation, Groq integration, authorized DB tools, and the floating Global AI Assistant with interactive step-by-step UI guidance.
2. **Features Included:**
   - Global floating AI Assistant button & chat drawer (`AIAssistantWidget.jsx`)
   - IssueFlow workflow Q&A + follow-up conversation context
   - Personal & project DB queries (`retrieveUserProjectData`, `retrieveIssueData`)
   - Opt-in Interactive Navigation Guidance (`GuidedTourOverlay.jsx` with Next, Previous, Skip, Finish)
3. **Frontend Changes:**
   - `frontend/src/components/ai/AIAssistantWidget.jsx`
   - `frontend/src/components/ai/GuidedTourOverlay.jsx`
   - `frontend/src/context/TourContext.jsx` (or state in `AppContext`) + `data-tour="..."` attributes on key buttons/nav items (`nav-issues`, `btn-new-issue`, `nav-kanban`, `nav-projects`, etc.)
   - Mount inside `AppShell.jsx`
4. **Backend Changes:**
   - Install `groq-sdk`
   - Create `backend/src/ai/{groqClient,promptRegistry,contextTools,guideRegistry,aiSchemas,aiService}.js`
   - Create `backend/src/routes/ai.routes.js` and mount `/api/v1/ai` in `app.js` with `aiLimiter`
5. **API Requirements:**
   - `POST /api/v1/ai/chat` (Body: `{ message, history, activeProjectId? }` -> `{ reply, suggestedGuide?, draft? }`)
   - `GET /api/v1/ai/guides/:guideId` (Returns predefined steps filtered by user role)
6. **Database Changes:** None required for Phase A (conversation history kept in client session; optional `ai_conversations` table can be added later if persistent chat history across logins is desired).
7. **Dependencies:** `groq-sdk`, `GROQ_API_KEY` in `backend/.env`.
8. **Security & Permissions:** `authenticateJWT`, RBAC-scoped Prisma queries in `contextTools.js`, role-filtered guides, strict Zod validation, rate limiting.
9. **Testing Approach:** Unit tests with mocked Groq responses for `aiSchemas` & `contextTools` RBAC; live API tests for Admin/PM/Developer data isolation; manual verification of guided tour in Light & Dark modes.
10. **Acceptance Criteria:**
    - Assistant answers live DB questions accurately for Admin, PM, and Developer without leaking unauthorized projects.
    - Follow-up questions preserve context.
    - Interactive tour starts **only** when user accepts and highlights real UI elements safely.
11. **Estimated Complexity:** High (core AI + tool-calling + tour engine).

---

### Phase B: Chat-Based Issue Creation & AI Assistance in New Issue Form
1. **Objective:** Enable conversational issue drafting in the AI Assistant and structured AI drafting inside `CreateIssueModal.jsx`.
2. **Features Included:**
   - Chat-based issue creation with missing-field follow-up questions, editable draft card, and explicit Confirm button
   - "Generate with AI" panel inside `CreateIssueModal.jsx` (title, description, type, priority, severity, reproduction steps, expected/actual result) with Accept / Edit / Reject controls
3. **Frontend Changes:**
   - `IssueDraftCard.jsx` inside `AIAssistantWidget.jsx` (calls existing `createIssue` API only on explicit confirmation)
   - AI Assist section in `CreateIssueModal.jsx`
4. **Backend Changes:**
   - Add `prepareIssueDraft` & `generateIssueDraftFromRoughText` to `aiService.js` and `aiSchemas.js`
   - Add `POST /api/v1/ai/draft-issue`
5. **API Requirements:**
   - `POST /api/v1/ai/chat` (returns `draft` when intent is `CREATE_ISSUE` and mandatory fields are collected)
   - `POST /api/v1/ai/draft-issue` (Body: `{ projectId, roughDescription }` -> validated structured suggestions)
6. **Database Changes:** None (reuses `POST /api/v1/issues`).
7. **Dependencies:** Phase A (`groqClient`, `aiService`).
8. **Security & Permissions:** Verifies user has access to target `projectId`; never auto-creates issues; enforces due-date and RBAC rules via `POST /api/v1/issues`.
9. **Testing Approach:** Test missing-field prompts, draft confirmation, duplicate prevention, and rough-text enhancement with Zod validation.
10. **Acceptance Criteria:**
    - Chat draft never writes to DB until user confirms; returns created `issueKey` with "Open Issue" action.
    - New Issue AI suggestions populate editable fields only when accepted.
11. **Estimated Complexity:** Medium.

---

### Phase C: AI Issue Summary, AI Project Insights & AI Report Explanation
1. **Objective:** Embed contextual AI analysis into Issue Details, Project Details, and Reports.
2. **Features Included:**
   - **AI Issue Summary** in `IssueDetailDrawer.jsx` (what it's about, status, findings, completed work, pending actions, next steps + Regenerate button)
   - **AI Project Insights** in `ProjectDetailPage.jsx` (progress, bottlenecks, critical/overdue risks, workload + Generate / Refresh buttons)
   - **AI Report Explanation** in `ReportsPage.jsx` (explains velocity, priority/type/status distributions, workload & bottlenecks alongside existing charts)
3. **Frontend Changes:**
   - Reusable `AIInsightCard.jsx` component (loading, error, retry, facts vs. recommendations layout, Light & Dark theme)
   - Integrate into `IssueDetailDrawer.jsx`, `ProjectDetailPage.jsx`, and `ReportsPage.jsx`
4. **Backend Changes:**
   - Add `generateIssueSummary`, `generateProjectInsights`, `explainReportData` to `aiService.js`
   - Add endpoints:
     - `POST /api/v1/ai/issues/:id/summary`
     - `POST /api/v1/ai/projects/:id/insights`
     - `POST /api/v1/ai/reports/explain`
5. **Database Changes:** None required (on-demand generation with optional in-memory/short-TTL caching if desired).
6. **Dependencies:** Phase A (`groqClient`, `contextTools`).
7. **Security & Permissions:** Each endpoint verifies project membership / Admin access before loading issue comments/logs or project metrics.
8. **Testing Approach:** Verify unauthorized project/issue IDs return `403`; verify all numbers in insights/explanations match DB aggregates; verify malformed AI JSON falls back gracefully.
9. **Acceptance Criteria:**
   - Issue Summary clearly separates documented facts from AI next steps.
   - Project Insights & Report Explanations reflect real authorized DB metrics and never replace existing charts.
10. **Estimated Complexity:** Medium.

---

## 4. Recommended Sequence & Decisions Required from Owner

1. **Recommended Start:** **Phase A** (Reusable AI Foundation + Global Assistant + Interactive Guided Tour), followed by **Phase B**, then **Phase C**.
2. **Clarifications / Decisions for Owner Sign-Off:**
   - **Groq API Key & Model:** Confirm you will provide `GROQ_API_KEY` in `backend/.env`, and confirm `llama-3.3-70b-versatile` as the default model.
   - **Chat History Persistence:** In Phase A, should AI chat conversation history live in the current browser session (recommended to avoid extra DB tables), or do you want a new `ai_conversations` PostgreSQL table to persist chat history across logins?
   - **Approval:** Please confirm if you approve this architecture and want to proceed with **Phase A**.
