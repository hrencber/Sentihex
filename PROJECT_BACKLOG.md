# Sentihex Project Backlog

**Last updated:** 2026-07-26
**Project:** Sentihex — Multi-tenant Phishing Awareness & Employee Security Training Platform

---

## Critical

> Issues that pose immediate security or operational risk. Must be resolved before any production deployment.

| ID | Description | Source | Notes |
|----|-------------|--------|-------|
| C-1 | **Rotate all leaked credentials** — `.env` and `.env.local` committed to git history contain live database password, SMTP credentials, and Vercel OIDC token | SECURITY_REPORT | Rotate Neon DB password, SMTP password, revoke Vercel token. Purge from git history with `git filter-repo`. |
| C-2 | **Remove weak hardcoded JWT secret fallback** — `session.ts` and `proxy.ts` fall back to `"phishing-awareness-secret-key-2024"` | SECURITY_REPORT | Crash at startup if `SESSION_SECRET` is missing. Generate 256-bit secret. |
| C-3 | **Per-company email sender** — Each company needs its own mail sender configuration (from name/address) | yenilikler.md | Currently `Company.emailFrom` exists in schema but not fully wired in email sending flow. |

---

## High Priority

> Must be fixed before production launch or next major release.

### Security

| ID | Description | Source |
|----|-------------|--------|
| H-1 | Add rate limiting on login endpoint (IP-based throttling, account lockout after N failed attempts) | SECURITY_REPORT |
| H-2 | Server-side password validation (min 8 chars, complexity requirements) — currently only client-side HTML validation | SECURITY_REPORT |
| H-3 | Improve temporary password generation (remove fixed prefix/suffix, increase entropy) | SECURITY_REPORT |
| H-4 | Set `CRON_SECRET` environment variable — cron endpoint falls back to admin session auth which doesn't work with Vercel Cron | SECURITY_REPORT |
| H-5 | Add HTTPS enforcement or document reliance on Vercel platform HTTPS | SECURITY_REPORT |
| H-6 | Sanitize simulation email HTML body (strip scripts, event handlers) to prevent abuse if admin account compromised | SECURITY_REPORT |

### Architecture

| ID | Description | Source |
|----|-------------|--------|
| A-1 | Extract duplicated `requireAdmin()` guard to single `lib/auth/authorization.ts` (3 copies exist) | TECH_DEBT |
| A-2 | Consolidate `AppShell.tsx` and `AdminShell.tsx` (~70% duplicate) into shared layout components | TECH_DEBT |
| A-3 | Consolidate `UsersTable.tsx` and `ReportsTable.tsx` (~80% duplicate) into generic `DataTable` component | TECH_DEBT |
| A-4 | Centralize all i18n translations into `lib/i18n.ts` (12+ scattered TR/EN objects) | TECH_DEBT |
| A-5 | Move `Lang` type from `quiz.ts` to shared types file to eliminate circular import risk | TECH_DEBT |
| A-6 | Standardize API response types (`ApiResult<T>` pattern) across all endpoints | TECH_DEBT |

---

## Medium Priority

> Should be addressed in current or next sprint.

### Security

| ID | Description | Source |
|----|-------------|--------|
| M-1 | Add Content-Security-Policy headers in `next.config.ts` | SECURITY_REPORT |
| M-2 | Add monitoring/retry for audit log failures (currently silent `console.error`) | SECURITY_REPORT |
| M-3 | Change session cookie `sameSite` from `"lax"` to `"strict"` | SECURITY_REPORT |
| M-4 | Move user deletion to Server Action (currently uses client fetch with no CSRF token) | SECURITY_REPORT |
| M-5 | Add security headers: HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy | SECURITY_REPORT |
| M-6 | Add rate limiting to all API routes (not just login) | SECURITY_REPORT |

### Performance

| ID | Description | Source |
|----|-------------|--------|
| P-1 | Review `force-dynamic` usage — consider ISR for read-heavy pages (companies, reports) | PERFORMANCE_REPORT |
| P-2 | Implement request deduplication with `React.cache()` across all pages | PERFORMANCE_REPORT |
| P-3 | Implement DB-side pagination for admin tables (currently full-table scans) | PERFORMANCE_REPORT |
| P-4 | Optimize admin quiz page — compute per-scenario stats at write time or use raw SQL aggregation | PERFORMANCE_REPORT |
| P-5 | Parallelize email sending in `send-reminder` route (currently sequential loop) | PERFORMANCE_REPORT |
| P-6 | Add `loading.tsx` skeleton loaders for all page transitions | PERFORMANCE_REPORT |
| P-7 | Add code splitting with `next/dynamic` for admin dialogs/modals | PERFORMANCE_REPORT |

---

## Low Priority

> Nice to have, can be deferred to future sprints.

| ID | Description | Source |
|----|-------------|--------|
| L-1 | Add brute-force protection on change-password endpoint | SECURITY_REPORT |
| L-2 | Fix redundant service worker registration on every navigation | PERFORMANCE_REPORT |
| L-3 | Add OpenAPI documentation for `/api/*` routes | TECH_DEBT |
| L-4 | Run bundle analysis and optimize large dependencies (`xlsx`, `jspdf`, `html-to-image`) | PERFORMANCE_REPORT |
| L-5 | Add global error boundaries (`global-error.tsx`, per-route `error.tsx`) | TECH_DEBT |
| L-6 | Remove unused `next-themes` dependency or implement theme toggle | TECH_DEBT |
| L-7 | Remove redundant `@types/nodemailer` dev dependency (nodemailer v7 ships own types) | TECH_DEBT |
| L-8 | Delete dead `prisma.config.ts` file | TECH_DEBT |
| L-9 | Delete `tsconfig.tsbuildinfo` from repo and add to `.gitignore` | TECH_DEBT |
| L-10 | Add environment variable validation at startup (`lib/env.ts`) | TECH_DEBT |
| L-11 | Consolidate mixed styling approaches (Tailwind only, inline only for dynamic brand colors) | TECH_DEBT |
| L-12 | Eliminate `any` types — add proper error type narrowing and type-safe JSON parsing | TECH_DEBT |

---

## Technical Debt

> Existing code quality issues that should be addressed opportunistically.

| ID | Description | Impact |
|----|-------------|--------|
| TD-1 | `requireAdmin()` duplicated in 3 files | Change requires 3 edits |
| TD-2 | `UsersTable.tsx` ↔ `ReportsTable.tsx` ~80% identical | ~400 lines duplicated |
| TD-3 | `AppShell.tsx` ↔ `AdminShell.tsx` ~70% identical | ~250 lines duplicated |
| TD-4 | 12+ scattered i18n objects with inconsistent naming (`T`, `LABELS`, `PAGE_LABELS`, `COL_LABELS`) | ~350 lines duplicated, new language requires 12+ file updates |
| TD-5 | `toLang()` defined in both `i18n.ts` and `quiz.ts` with circular import risk | Maintenance hazard |
| TD-6 | Status label maps in both `user-status.ts` and `risk.ts` — inconsistent accessor naming | Pattern inconsistency |
| TD-7 | Mixed error handling patterns (`{ error? }`, `{ error }`, `{ ok }`) | Frontend must handle all patterns |
| TD-8 | `PhishingAttempt.answers` stored as JSON string instead of JSONB | Prevents server-side aggregation |
| TD-9 | No test infrastructure (no vitest, jest, or playwright config) | High regression risk |
| TD-10 | No `error.tsx` or `global-error.tsx` anywhere | White screen on production errors |
| TD-11 | `Setting` model uses string PK with no schema validation on allowed keys | Could store arbitrary data |

---

## Bugs

> Known defects that need fixing.

| ID | Description | Status |
|----|-------------|--------|
| B-1 | ~~System Administrator text shows in Turkish when language is English~~ | ✅ Fixed |
| B-2 | ~~Delete icon missing tooltip (Edit, Reset Password, Details had tooltips)~~ | ✅ Fixed |

---

## Improvements

> Enhancements to existing features or UX refinements.

| ID | Description | Priority |
|----|-------------|----------|
| I-1 | Add tooltip to Delete icon button for consistency | ✅ Done |
| I-2 | Remove default-based deadline — use company-based deadlines only | ✅ Done |
| I-3 | User edit feature — founder can edit all, admin can only edit users | ✅ Done |
| I-4 | Password reset request — generate and send new password | ✅ Done |
| I-5 | Each company should have its own email sender (name/address) | ⏳ Pending (see C-3) |

---

## Completed

> Work that has been finished and verified.

| ID | Description | Completed |
|----|-------------|-----------|
| COM-1 | Password reset request — generate and send new password to user | ✅ |
| COM-2 | User edit feature — role-based editing (founder: all, admin: users only) | ✅ |
| COM-3 | System Administrator text localization fix (English was showing Turkish) | ✅ |
| COM-4 | Default-based deadline removed — company-based deadlines implemented | ✅ |
| COM-5 | Delete icon tooltip added for UI consistency | ✅ |
| COM-6 | Database indexes added on `User.companyId` and `PhishingAttempt.userId` | ✅ |
| COM-7 | `getFreshSession()` wrapped with `React.cache()` for request deduplication | ✅ |
| COM-8 | Redundant `getDeadline()` → `daysUntilDeadline()` calls optimized | ✅ |
