# IssueFlow – Executive QA Audit Summary

**Audit Date:** 2026-12-09  
**Audited Application:** IssueFlow (`http://localhost:5174` + `http://localhost:5050`)  
**Modification Policy:** Strict read-only audit — zero application code, configuration, or database records were modified.

---

## 1. Audit Metrics

| Metric | Value |
|---|---:|
| **Total Pages / Routes Discovered** | 12 routes + Global Modals / Drawer / Byro Widget |
| **Total Test Cases Executed** | 27 |
| **Passed Test Cases** | 13 (11 clean + 2 passed with minor UI notes) |
| **Failed Test Cases** | 14 |
| **Blocked Test Cases** | 0 *(initial `HTTP 429` tail-end checks were completed in the second browser pass)* |
| **Total Confirmed Issues** | **22** |
| **Critical Issues** | **0** |
| **High-Priority Issues** | **5** (`QA-001` – `QA-005`) |
| **Medium-Priority Issues** | **10** (`QA-006` – `QA-015`) |
| **Low-Priority Issues** | **7** (`QA-016` – `QA-022`) |

---

## 2. Major Findings & Risks

1. **Backend Stability & Rate Limiting (`QA-001`, `QA-002`):**
   - Invalid UUID path parameters on `/api/v1/issues/:id` and `/api/v1/projects/:id` throw an unhandled Prisma `P2007` error (`HTTP 500`).
   - `authLimiter` wraps `GET /api/v1/auth/me` (session restore) in addition to `/login`, causing normal navigation/reloads to exhaust the 100-request window and surface raw `"Request failed with status code 429"` errors on `/login`.
2. **Layout Overlap & Laptop-Width Overflow (`QA-003`, `QA-004`, `QA-005`):**
   - The fixed `"Ask Byro"` FAB overlaps primary controls (`Update Password` on `/profile`, `Manage in Projects` on `/settings`) and chart/activity content across multiple pages.
   - At `1366x768`, `/issues` pushes the `Due Date` column offscreen (`1200px` table inside `1054.67px`) and `/kanban` clips `Resolved` and hides `Closed`.
3. **Accessibility Gaps (`QA-008`, `QA-009`, `QA-010`, `QA-011`):**
   - `Create New Issue` modal lacks a focus trap (`Tab` escapes to header buttons), form inputs/selects in `CreateIssueModal` / `IssueDetailDrawer` / `/settings` lack `htmlFor`/`id` pairings, `SearchableSelect` nests a clear button inside a `<button>` trigger, and the mobile `+ New Issue` button has no accessible name.
4. **Functional & UX Polish (`QA-006`, `QA-007`, `QA-012`):**
   - `Recent Activity` prints `"updated undefined"` for `COMMENT_EDITED` and `COMMENT_DELETED`.
   - Byro How-To responses leak raw `---` and internal guide ID metadata.
   - `/notifications` lacks the `Mark all read` button present in the header bell popover.

---

## 3. Untested / Partially Tested Areas

- Kanban pointer drag-and-drop (quick-move workflow buttons tested instead).
- First-login `/change-password` UI page and `/users` transfer animation UI (backend enforcement & DB persistence verified via isolated API tests; avoided creating permanent stray accounts in the shared DB).
- Empty-state UI rendering with a 0-project/0-issue account.
- Full step-by-step Byro Guided Tour overlay progression.

---

## 4. Recommended Fixing Order

1. **Immediate (Backend Stability & Auth UX):**
   - Fix `QA-001` (validate UUID params / handle Prisma `P2007` as `400`/`404`).
   - Fix `QA-002` (scope `authLimiter` only to `/login` & `/change-password`, return structured JSON, and show a friendly 429 message on `/login`).
2. **High-Impact Layout & Usability Fixes:**
   - Fix `QA-003` (add bottom clearance on `<main>` or reposition `"Ask Byro"` FAB so it never covers `Update Password`, links, or charts).
   - Fix `QA-004` & `QA-005` (make `/issues` table and `/kanban` columns fit/scroll cleanly at `1366x768` without hiding `Due Date` or clipping `Resolved`).
3. **Functional & AI Formatting Bugs:**
   - Fix `QA-006` (`COMMENT_EDITED`/`COMMENT_DELETED` labels in `Recent Activity`).
   - Fix `QA-007` (render/strip `---` and suppress internal guide ID tags in Byro responses).
   - Fix `QA-012` (add `Mark all read` to `/notifications`).
4. **Accessibility & Control Consistency:**
   - Fix `QA-008`, `QA-009`, `QA-010`, `QA-011` (Modal focus trap, `htmlFor`/`id` labels, mobile `aria-label="New Issue"`, un-nested `SearchableSelect` clear button).
   - Fix `QA-013`, `QA-014`, `QA-015` (select height alignment, canonical `Asia/Kolkata` timezone, route-level `React.lazy` code-splitting).
5. **Cosmetic & Polish (`QA-016` – `QA-022`):**
   - Clean up table wrapping, breadcrumb ellipsis, `My Assigned Issues` key wrapping, Dark Mode `color-scheme: dark` on date inputs, focus rings on native selects, and `/profile` card height alignment.
