# Architecture Review: Sentihex

**Project:** Sentihex — Security Awareness & Phishing Simulation Platform
**Stack:** Next.js 16.2.9 (App Router) · React 19 · TypeScript · Prisma 7.8.0 · Neon PostgreSQL · Tailwind CSS v4 · shadcn/ui · Vercel
**Last reviewed:** 2026-06-29

---

## 1. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Browser (Client)                            │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │ Dashboard│ │  Quiz    │ │  Video   │ │Sim Landing│ │  Admin   │ │
│  ├──────────┤ ├──────────┤ ├──────────┤ ├──────────┤ ├──────────┤ │
│  │AppShell  │ │Phishing  │ │VideoPlayer│ │ Fake Login│ │AdminShell│ │
│  │ (sidebar)│ │Quiz (10  │ │(seek-    │ │Form /     │ │ (sidebar) │ │
│  │          │ │scenarios)│ │blocked)  │ │Awareness  │ │          │ │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘ │
└──────────────────────┬──────────────────────────────────────────────┘
                       │ HTTP / HTTPS
                       ▼
┌──────────────────────────────────────────────────────────────────────┐
│                   Next.js Server (Vercel Edge/Node)                  │
│                                                                      │
│  ┌──────────────┐  ┌────────────────────┐  ┌──────────────────────┐  │
│  │   proxy.ts   │  │  App Router Pages  │  │   API Route Handlers │  │
│  │  Middleware   │  │  (RSC + Client)    │  │   (/api/*)           │  │
│  │  Auth Guard   │  │                    │  │                      │  │
│  └──────────────┘  └────────────────────┘  └──────────────────────┘  │
│                          │                      │                     │
│                    ┌─────┴──────────────────────┴─────┐               │
│                    │       Server Actions              │               │
│                    │  (lib/actions/*.ts, app/admin/*)   │               │
│                    └─────┬──────────────────────┬─────┘               │
│                          │                      │                     │
│           ┌──────────────┴──────┐    ┌──────────┴──────────────┐     │
│           │    lib/prisma.ts    │    │   lib/session.ts        │     │
│           │  (PrismaClient)     │    │   (JWT create/verify)   │     │
│           └──────────┬──────────┘    └─────────────────────────┘     │
│                      ▼                                                │
│           ┌──────────────────┐                                       │
│           │  Neon PostgreSQL  │  ←────────── Vercel Postgres         │
│           │  (Pooled Conn)    │            (serverless driver)        │
│           └──────────────────┘                                       │
│                                                                      │
│  ┌────────────┐ ┌──────────────┐ ┌──────────────┐                   │
│  │  lib/mail.ts│ │  lib/emails.ts│ │  lib/certificate.ts             │
│  │ (nodemailer)│ │ (Email tmpl) │ │ (jsPDF)      │                   │
│  └────────────┘ └──────────────┘ └──────────────┘                   │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────┐      │
│  │  External: Anthropic SDK (AI scenario generation)          │      │
│  └────────────────────────────────────────────────────────────┘      │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 2. Route Architecture

### Route Groups

```
app/
├── layout.tsx                         # Root layout (fonts, Vercel analytics, SW)
├── (auth)/                            # (implicit — no group dir, no layout)
│   └── login/page.tsx                 # Login page (client)
├── (user)/                            # User routes (with AppShell)
│   ├── layout.tsx                     # AppShell + getFreshSession()
│   ├── dashboard/page.tsx             # Employee dashboard
│   ├── video/page.tsx                 # Training video player
│   ├── quiz/
│   │   ├── page.tsx                   # Quiz page (10 scenarios)
│   │   └── results/page.tsx           # Results + certificate + confetti
│   ├── certificate/page.tsx           # Certificate download
│   └── settings/page.tsx              # Language + password change
├── admin/                             # Admin routes (with AdminShell)
│   ├── layout.tsx                     # AdminShell + session guard
│   ├── page.tsx                       # Overview (stats, risk, deadline)
│   ├── users/
│   │   ├── page.tsx                   # User table (search, filter, CRUD)
│   │   ├── [id]/page.tsx             # User detail page
│   │   └── components/               # AddUserDialog, ExcelImportDialog, etc.
│   ├── companies/
│   │   └── page.tsx                   # Company CRUD
│   ├── simulations/
│   │   ├── page.tsx                   # Campaign list + create
│   │   └── [id]/page.tsx             # Campaign detail (target table)
│   ├── reports/
│   │   └── page.tsx                   # Reports table + CSV/PDF export
│   ├── quiz/
│   │   └── page.tsx                   # Scenario stats + AI generator
│   ├── audit/
│   │   └── page.tsx                   # Audit log table
│   └── settings/page.tsx             # Deadline, password, language
├── sim/
│   └── [token]/page.tsx              # Phishing sim landing (fake login / awareness)
└── api/
    ├── quiz/submit/route.ts           # POST: submit quiz → grade → email
    ├── video-progress/route.ts         # PATCH/GET: video watch progress
    ├── certificate/route.ts            # GET: download certificate PDF
    ├── admin/
    │   ├── export-report/route.ts      # GET: XLSX report
    │   ├── export-pdf-report/route.ts  # GET: PDF report
    │   ├── import-users/route.ts       # POST: Excel user import
    │   ├── send-reminder/route.ts      # POST: deadline reminders
    │   ├── users/[id]/route.ts         # DELETE: single user
    │   └── generate-scenarios/route.ts # POST: AI scenario generation
    ├── sim/
    │   ├── o/[token]/route.ts          # GET: 1×1 tracking pixel
    │   └── s/[token]/route.ts          # POST: fake login form submission
    └── cron/
        └── deadline-reminders/route.ts # GET: scheduled deadline reminders
```

### Middleware (`proxy.ts`)

- **Purpose:** JWT auth guard + admin route protection
- **Public paths:** `/login`, `/sim`, `/api/sim`, `/api/cron`
- **Matcher:** Excludes static files, `_next/*`, `favicon.ico`, and `/api/video-progress`
  - Note: `/api/video-progress` is excluded from middleware — the route handles its own auth
- **Secret:** Uses hardcoded fallback `"phishing-awareness-secret-key-2024"` if `SESSION_SECRET` is not set
- **Weakness:** Duplicates the secret from `lib/session.ts` (same fallback string)

---

## 3. Auth Flow

```
Login Form
   │ POST (server action: login())
   ▼
Validate email + password (bcrypt compare)
   │
   ├─ Fail → return { error: "..." }
   │
   └─ Success → createSession(payload)
                    │
                    ▼
            SignJWT(payload, HS256, 7d)
                    │
                    ▼
            Set cookie "pa_session" (httpOnly, secure, sameSite=lax)
                    │
                    ▼
            redirect("/dashboard" or "/admin")

Subsequent requests:
  proxy.ts middleware → jwtVerify(cookie) → redirect if invalid/expired
       │
       ▼
  Page/Component → getFreshSession() → re-read from DB → silent cookie refresh if changed
```

**Key points:**
- Sessions are server-only JWT with 7-day expiry, no refresh token mechanism
- `getFreshSession()` re-fetches user from DB on every call (no caching)
- Language is stored both in JWT and in DB (`User.language`)
- Admin routes check `role === "ADMIN"` both in middleware and in server actions

---

## 4. Data Model (Prisma Schema)

```
Company
  id, name, logoUrl, primaryColor, emailFrom, deadline, createdAt
  ├── users: User[]

User
  id, name, email, password, role (ADMIN|EMPLOYEE), department, language, companyId
  createdAt
  ├── company: Company?
  ├── videoProgress: VideoProgress?
  ├── phishingAttempts: PhishingAttempt[]
  └── simulationTargets: SimulationTarget[]

VideoProgress
  id, userId, watchedPct, completed, startedAt, completedAt
  └── user: User

PhishingAttempt
  id, userId, answers (JSON string), correct, total, passed, attemptNo, completedAt
  └── user: User

SimulationCampaign
  id, companyId, name, subject, bodyHtml, fromName, status (draft|sent), createdBy, createdAt, sentAt
  ├── company: Company
  └── targets: SimulationTarget[]

SimulationTarget
  id, campaignId, userId, token (UUID), sentAt, openedAt, clickedAt, submittedAt
  ├── campaign: SimulationCampaign
  └── user: User

Setting
  key (PK), value

AuditLog
  id, action, actorEmail, actorName, detail, createdAt
```

**Observations:**
- ✅ `User.email` has `@unique` — good
- ✅ `SimulationTarget.token` has `@unique` — good
- ❌ No database indexes on `AuditLog.createdAt`, `PhishingAttempt.userId`, `SimulationTarget.campaignId`
- ❌ `Setting` uses `key` as PK (string) — fine but no schema validation on allowed keys
- ❌ `PhishingAttempt.answers` stored as JSON string (no Postgres JSONB type)

---

## 5. Component Architecture

### Shared Components (`src/components/`)

```
├── ui/                   # shadcn/ui primitives
│   ├── button.tsx
│   ├── dialog.tsx
│   └── select.tsx
├── AppShell.tsx          # User layout (sidebar, profile dropdown, logout)
├── AdminShell.tsx        # Admin layout (sidebar, profile dropdown, logout) — ~70% duplicate
├── PhishingQuiz.tsx      # Interactive quiz component (10 scenarios)
├── VideoPlayer.tsx       # Anti-fast-forward video player (2s debounce)
├── CertificateButton.tsx # Certificate download from client
├── ChangePasswordForm.tsx
├── ConfettiEffect.tsx    # canvas-confetti wrapper
├── ScenarioFrame.tsx     # Scenario component renderer
├── ServiceWorkerRegister.tsx
└── scenarios/            # 10 phishing scenario components (email/SMS)
```

### Server-Client Boundary

| Page/Component | Type | Why Client? |
|---|---|---|
| `PhishingQuiz` | Client | Interactive quiz state, animations |
| `VideoPlayer` | Client | Video playback, seek tracking, debounce |
| `UsersTable` | Client | Search, filter, pagination, selection |
| `ReportsTable` | Client | Search, filter, pagination |
| `SimulationsManager` | Client | Form state, campaign creation |
| `CompaniesManager` | Client | Dialog state, form validation |
| `AddUserDialog` | Client | Dialog open/close, form state |
| `ExcelImportDialog` | Client | File upload, parsing state |
| `SendReminderButton` | Client | Button state, fetch + confirm dialog |
| `CertificateDownloadButton` | Client | Async import (html-to-image, jsPDF) |
| `AiScenarioGenerator` | Client | Form state, fetch/loading |
| `LoginForm` (in page) | Client | Form state, server action |
| `ChangePasswordForm` | Client | Form state, server action |
| All `layout.tsx` | Server | Session fetch, redirect |
| All `page.tsx` (main) | Server | Data fetch, render |

---

## 6. State Management

There is no global state library (Redux, Zustand, etc.). State is managed via:

1. **Server Components** — data fetched on server, passed as props
2. **Server Actions** — form mutations, revalidatePath for cache invalidation
3. **React useState** — local UI state (dialogs, search, filters)
4. **URL search params** — company filter, tab state
5. **Cookies** — session JWT, language preference (in JWT)
6. **Prisma** — single source of truth for all persistent state

No `useContext`, no `useReducer`, no React Query/SWR.

---

## 7. Key Data Flows

### Quiz Submission Flow
```
PhishingQuiz (client) → /api/quiz/submit (POST)
  → prisma.phishingAttempt.create({ answers: JSON.stringify(...) })
  → isPassed() → update attempt
  → after() → send completion email (PDF certificate as attachment)
  → redirect /quiz/results
```

### Video Progress Flow
```
VideoPlayer (client) → PATCH /api/video-progress (every 2s debounce)
  → upsert VideoProgress (watchedPct, completed, completedAt)
  → No email trigger on video completion (quiz completion triggers email)
```

### Simulation Tracking Flow
```
Admin creates campaign → prisma.SimulationCampaign + targets
  ↓
Send campaign → sendMail() with {{link}} token + 1×1 tracking pixel
  ↓
Target opens email → GET /api/sim/o/[token] → 1×1 GIF → update openedAt
  ↓
Target clicks link → /sim/[token] (fake login form) → update clickedAt
  ↓
Target submits form → POST /api/sim/s/[token] → update submittedAt → redirect ?done=true
  ↓
Awareness page shown → phishing education tips + link to /login
```

---

## 8. External Dependencies

| Dependency | Version | Purpose |
|---|---|---|
| next | ^16.2.9 | Framework |
| react, react-dom | ^19.1.0 | UI |
| @prisma/client, prisma | ^7.8.0 | ORM |
| @prisma/adapter-pg | latest | Neon PG adapter |
| jose | ^6.0.10 | JWT sign/verify |
| bcryptjs | ^3.0.2 | Password hashing |
| nodemailer | ^7.0.2 | SMTP email |
| jsPDF | ^3.0.1 | Certificate PDF |
| xlsx | ^0.18.5 | Excel report export |
| html-to-image | ^1.11.11 | DOM→PNG for certificate |
| canvas-confetti | ^1.9.2 | Celebration effect |
| lucide-react | ^0.510.0 | Icons |
| @anthropic-ai/sdk | ^0.49.1 | AI scenario generation |
| next-themes | ^0.4.6 | Dark/light mode (unused? no theme toggle found) |
| @vercel/analytics | ^1.5.0 | Analytics |
| @vercel/speed-insights | ^1.2.0 | Core Web Vitals |
| geist (font) | ^1.3.0 | Typography |
| tailwindcss | ^4.1.0 | CSS utility framework |
| postcss | ^8.5.3 | CSS processing |
| typescript | ^5.8.3 | Language |
| @eslint/next | ^9.24.0 | Linting |
| @types/bcryptjs | ^2.4.6 | Types |
| @types/nodemailer | ^6.4.17 | Types |

---

## 9. Deployment Architecture

```
┌─────────────────────────────────────────────┐
│              Vercel (Production)             │
│                                             │
│  ┌─────────────────────────────────────┐   │
│  │  Next.js Server (Node.js Runtime)   │   │
│  │  - All routes (SSR + API + Actions) │   │
│  │  - Middleware (Edge? Node? —       │   │
│  │    proxy.ts uses jose, runs same    │   │
│  │    runtime as the rest)             │   │
│  └─────────────────────────────────────┘   │
│                    │                        │
│  ┌─────────────────▼───────────────────┐   │
│  │  Neon PostgreSQL (Serverless Pool)  │   │
│  │  DATABASE_URL with -pooler suffix   │   │
│  └─────────────────────────────────────┘   │
│                    │                        │
│  ┌─────────────────▼───────────────────┐   │
│  │  Environment Variables               │   │
│  │  - SESSION_SECRET                    │   │
│  │  - ANTHROPIC_API_KEY                 │   │
│  │  - SMTP_HOST/USER/PASS               │   │
│  │  - NEXT_PUBLIC_BASE_URL             │   │
│  │  - CRON_SECRET (currently empty)     │   │
│  └─────────────────────────────────────┘   │
└─────────────────────────────────────────────┘
```

**Notes:**
- No edge runtime used (all routes use Node.js runtime)
- No ISR/SSG — all protected pages use `export const dynamic = "force-dynamic"`
- Cron jobs can be configured via Vercel Cron Jobs → `GET /api/cron/deadline-reminders`
- No custom `vercel.json` or deployment configuration found

---

## 10. Architectural Concerns

### Positive
- Clean separation of server/client boundaries
- Server Actions for mutations (not exposed API routes for CRUD)
- Singleton PrismaClient (prevents connection leaks)
- Audit logging is best-effort (doesn't crash the app)
- `after()` used for non-blocking email in quiz submission
- Simulation tracking pixel is privacy-aware (1×1, transparent)
- Phishing awareness page educates users (not just a trap)

### Concerns
1. **Auth secret duplicated**: `proxy.ts` and `lib/session.ts` both hardcode the same fallback string — any change must be duplicated
2. **No request deduplication**: Every page call to `getFreshSession()` hits the DB even if the session was just verified in middleware
3. **All pages force-dynamic**: Zero caching means every request is a full render — no ISR, no partial prerendering
4. **Two near-identical shells**: `AppShell.tsx` and `AdminShell.tsx` share ~70% code (profile dropdown, sidebar, logout, user avatar)
5. **No error boundaries**: No `error.tsx` or `global-error.tsx` for any route group
6. **No loading states**: No `loading.tsx` for page transitions (except client-side spinners)
7. **Inline i18n scattershot**: 12+ files define their own TR/EN objects instead of using `lib/i18n.ts`
8. **No testing infrastructure**: Zero test files, no vitest/jest config, no Playwright
