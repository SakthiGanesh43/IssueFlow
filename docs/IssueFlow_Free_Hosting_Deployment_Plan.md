# IssueFlow – Free Hosting & Deployment Plan (Planning Only)

**Status:** Proposal for Review & Approval — **No deployment or cloud setup has been started.**  
**Objective:** Host IssueFlow on free-tier cloud platforms with a shareable public URL while keeping local development (`localhost:5173` / `localhost:5050` / local PostgreSQL) completely independent and untouched.

---

## 1. Deployment Requirements Inspected from Codebase

- **Frontend (`frontend/`):** Vite 8 + React 19 SPA (`npm run build` outputs static bundle to `frontend/dist/`). Requires SPA fallback routing (`/* -> /index.html`) and build-time `VITE_API_URL`.
- **Backend (`backend/`):** Node.js + Express 5 (`node src/server.js`), listens on `process.env.PORT`. Uses `helmet`, `cors` (controlled by `CORS_ORIGIN`), `bcryptjs`, `jsonwebtoken`, `groq-sdk`, and `multer`.
- **Database (`backend/prisma/`):** PostgreSQL with Prisma 7 (`prisma7.config.ts`, 6 additive SQL migrations).
- **File Uploads (`backend/src/routes/files.routes.js`):** Currently writes binary files to local disk (`backend/uploads/`). **Cloud free tiers (Render/Railway/Fly ephemeral containers) wipe local disk on restart/redeploy**, so production file storage should use a free-tier S3-compatible object store.

---

## 2. Recommended Free-Tier Platform Stack

| Layer | Recommended Platform | Alternative | Why It Fits IssueFlow |
|---|---|---|---|
| **Frontend (Static SPA)** | **Vercel** (Hobby Free) | Render Static Sites / Cloudflare Pages | Instant GitHub deploys, automatic HTTPS, built-in Vite detection, clean `vercel.json` SPA rewrites |
| **Backend (Node.js API)** | **Render** (Free Web Service) | Koyeb / Leapcell | Native Node.js + Express support, GitHub auto-deploy, no credit card required for free Web Services |
| **Database (PostgreSQL)** | **Neon** (Free Tier) | Supabase Free | Serverless PostgreSQL compatible with Prisma 7 + `@prisma/adapter-pg`, instant branching, no credit card required |
| **File Storage (Object Store)** | **Cloudflare R2** (Free Tier) or **Supabase Storage** (Free Tier) | Cloudinary (images/PDF) | Persistent cloud storage so uploaded attachments survive backend restarts/redeploys |
| **AI Provider** | **Groq Cloud** (Existing Free Tier) | — | Already integrated (`GROQ_API_KEY`, `openai/gpt-oss-120b`) |

---

## 3. Proposed Hosting Architecture

```mermaid
flowchart LR
  User["External User Browser"] -->|HTTPS| FE["Vercel (React + Vite Static SPA)"]
  FE -->|REST API + Bearer JWT| BE["Render Free Web Service (Node.js + Express 5)"]
  BE -->|Prisma 7 + SSL| DB["Neon Managed PostgreSQL"]
  BE -->|Signed / Streamed Objects| S3["Supabase Storage / Cloudflare R2"]
  BE -->|HTTPS SDK| AI["Groq API (Byro AI)"]

  Dev["Local Developer Machine"] --> LocalFE["localhost:5173"]
  LocalFE --> LocalBE["localhost:5050"]
  LocalBE --> LocalPG["Local PostgreSQL (issueflow)"]
  LocalBE --> LocalDisk["backend/uploads/"]
```

---

## 4. Local & Hosted Environment Separation

- **Zero Impact on Localhost:**
  - `frontend/.env` remains `VITE_API_URL=http://localhost:5050/api/v1`.
  - `backend/.env` remains pointed to `postgresql://...@localhost:5432/issueflow`.
  - `.env` files are never committed; production values are configured exclusively in Vercel and Render dashboards.
- **Production Configuration Separation:**
  - **Vercel Env:** `VITE_API_URL=https://<render-service>.onrender.com/api/v1`
  - **Render Env:** `NODE_ENV=production`, `DATABASE_URL=<neon-ssl-connection-string>`, `CORS_ORIGIN=https://<vercel-app>.vercel.app`, `JWT_SECRET=<fresh-production-64-char-secret>`, `GROQ_API_KEY=<key>`, `GROQ_MODEL=openai/gpt-oss-120b`, `APP_TIMEZONE=Asia/Kolkata`.
- **Auth & CORS:** IssueFlow uses `Authorization: Bearer <JWT>` (no cross-site cookies required), which avoids third-party cookie restrictions across Vercel and Render domains. Setting `CORS_ORIGIN` to the exact Vercel origin secures cross-origin requests.
- **Prisma Production Migrations:** Run `npx prisma migrate deploy --config prisma7.config.ts` in Render's Build Command (never `migrate dev` or `migrate reset`), followed by `npx prisma generate --config prisma7.config.ts`.

---

## 5. Required Accounts & Dependencies (User to Provide After Approval)

1. **GitHub Repository** with latest IssueFlow code pushed.
2. **Vercel Account** (linked to GitHub).
3. **Render Account** (linked to GitHub).
4. **Neon Account** (to create the production `issueflow` PostgreSQL database).
5. **Storage Account** (Supabase Storage or Cloudflare R2) if persistent cloud file uploads are required on the hosted demo.
6. **Groq API Key** (entered directly into Render dashboard — never shared in chat or committed to Git).

---

## 6. Free-Tier Limitations & Trade-Offs

- **Render Free Web Service:** Spins down after ~15 minutes of inactivity, causing a **30–60 second cold-start delay** on the first request after idle; 750 free instance hours/month; **ephemeral filesystem** (local `uploads/` wiped on spin-down/redeploy).
- **Vercel Hobby Free:** Intended for non-commercial/personal demos; generous static bandwidth and automatic HTTPS; no payment card required.
- **Neon Free Tier:** Limited storage (~0.5 GB) and monthly compute hours; scales to zero when idle (brief ~1–2s DB wake-up).
- **Cloudflare R2 / Supabase Storage:** R2 offers 10 GB free storage (requires card verification); Supabase Storage offers 1 GB free without card (pauses project after 7 days of inactivity).
- **Groq Free Tier:** Per-minute and daily token/request rate limits apply to Byro AI.
- **Suitability:** Well-suited for stakeholder demos, portfolio reviews, and temporary sharing; not intended for high-availability production SLAs.

---

## 7. Production Configuration Changes Needed Before Deployment (Not Yet Applied)

1. Add `frontend/vercel.json` with SPA rewrite (`"source": "/(.*)", "destination": "/index.html"`) so direct links like `/projects/:id` and `/issues?issue=:id` do not 404 on refresh.
2. Add a storage adapter in `backend/src/routes/files.routes.js` (`STORAGE_DRIVER=local|s3`) so local dev keeps using `backend/uploads/` while production streams files to cloud object storage.
3. Verify `prisma/seed.js` is run once against Neon (or create initial Admin user securely) with non-public production credentials.

---

## 8. Step-by-Step Deployment Sequence (Awaiting Your Approval)

1. Provision Neon PostgreSQL database and obtain SSL `DATABASE_URL`.
2. Add `frontend/vercel.json` and optional `STORAGE_DRIVER` abstraction (keeping local defaults unchanged).
3. Deploy `backend/` on Render with build command `npm install && npx prisma generate --config prisma7.config.ts && npx prisma migrate deploy --config prisma7.config.ts` and start command `npm start`.
4. Verify `GET https://<render-url>/api/v1/health` returns `200 OK`.
5. Deploy `frontend/` on Vercel with `VITE_API_URL` pointing to Render.
6. Update `CORS_ORIGIN` on Render to the final Vercel URL and verify login, projects, issues, timeline, reports, and Byro AI.

---

## 9. Potential Risks & Mitigation

| Risk | Mitigation |
|---|---|
| Render cold start causes initial login timeout | Inform demo users of initial 30–60s wake-up or ping `/api/v1/health` beforehand |
| Ephemeral disk loses uploaded attachments | Use Supabase Storage / R2 via `STORAGE_DRIVER` in production |
| Accidental writes from localhost to prod DB | Never place Neon `DATABASE_URL` in local `backend/.env` |
| Exposed demo credentials | Change seeded passwords or provision dedicated demo accounts before sharing URL |
