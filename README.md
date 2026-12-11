# IssueFlow

> **A smarter way to manage software issues and development workflows.**

IssueFlow is a full-stack SaaS platform for software teams to report, assign, track, discuss, and resolve bugs and development issues.

---

## Current Phase: Task 1 — Full-Stack Application (without AI)

- **Frontend:** React + Vite (JavaScript) + Tailwind CSS v4 (Light & Dark themes) + React Router + Axios + Lucide React + Recharts
- **Backend:** Node.js + Express.js + Zod validation + JWT authentication + bcrypt password hashing + RBAC middleware
- **Database:** PostgreSQL + Prisma ORM + Prisma migrations & seed data

---

## Repository Structure

```text
IssueFlow/
├── backend/                               # Express.js REST API + Prisma + PostgreSQL
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.js
│   └── src/
│       ├── config/                        # env & PrismaPg client
│       ├── middleware/                    # JWT auth, RBAC, Zod validation, errorHandler
│       ├── routes/                        # auth, users, projects, issues, reports, notifications
│       ├── validators/                    # Zod request schemas
│       └── utils/                         # errors & DB/UI enum mappers
├── frontend/                              # React + Vite + Tailwind CSS
├── docs/
│   ├── 01-project-plan-and-architecture.md
│   └── 02-prototype-specification.md
├── 00-issueflow-master-instructions.md
├── .gitignore
└── README.md
```

---

## Setup & Run Instructions

### Prerequisites
- Node.js 20+ (tested on Node v22.13.1)
- Local PostgreSQL 15+ running on `localhost:5432`

### 1. Backend Setup
```bash
cd backend
npm install
```

Configure `backend/.env` with your local PostgreSQL credentials:
```env
PORT=5050
NODE_ENV=development
DATABASE_URL="postgresql://<USER>:<PASSWORD>@localhost:5432/issueflow?schema=public"
JWT_SECRET="replace-with-strong-random-secret"
JWT_EXPIRES_IN="7d"
CORS_ORIGIN="http://localhost:5173"
```

Run Prisma migrations, seed the database, and start the API server:
```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

### Seeded Development Accounts (Password: `Password123!`)
- **Admin:** `sakthiganesh@gmail.com` (Sakthi Ganesh)
- **Project Manager:** `nivas@gmail.com` (Nivas)
- **Developer:** `venkatesh@gmail.com` (Venkatesh)
- **Developer:** `gayatri@gmail.com` (Gayatri)

### Creating Additional Users & Project Assignment
1. Sign in as an **Admin** (`sakthiganesh@gmail.com`).
2. Open **Users** in the left sidebar and click **Create User** to provision a new account (name, email, initial password, and application role).
3. The newly created user can sign in immediately on `/login` with their email and initial password.
4. Open **Projects** -> **New Project** (Admin-only) to create a project and assign it to an existing **Project Manager**.
5. The assigned Project Manager can then open **Project Members** to add existing Developers to that project.

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.
