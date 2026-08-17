# Performance Report: Sentihex

---

## Fixes Applied (2026-06-29)

| # | Fix | Files Changed | Impact |
|---|---|---|---|
| F-1 | Added database indexes on `User.companyId` and `PhishingAttempt.userId` | `prisma/schema.prisma`, migration `20260629172345_add_performance_indexes` | Reduces sequential scans when filtering users by company or fetching latest attempt — O(n) → O(log n) |
| F-2 | Wrapped `getFreshSession()` with `React.cache()` | `src/lib/current-user.ts` | Deduplicates the session DB query when layout + page both call it in the same render pass (every admin/user page) |
| F-3 | Removed redundant `getDeadline()` → `daysUntilDeadline()` calls | `src/app/admin/page.tsx`, `src/app/admin/settings/page.tsx`, `src/app/(user)/dashboard/page.tsx` | `daysUntilDeadline()` internally calls `getDeadline()` again — fixed by computing `daysLeftFrom()` directly, saving 1 DB round-trip per page render |

---

## 1. Caching & Rendering Strategy

### Issue P-1: All protected pages use `force-dynamic`

**Files:** Every `page.tsx` and layout in `(user)/` and `admin/` route groups

```typescript
export const dynamic = "force-dynamic";
```

**Impact:** Zero static generation or ISR. Every request:
1. Re-executes the server component
2. Makes fresh Prisma queries
3. Fully renders HTML on the server

**For a 1000-user company:** The admin overview page re-computes risk scores for all 1000 users on every visit.

**Recommendation:**
- Pages like `/admin/companies` (read-heavy, low update frequency) → use ISR with `revalidate`
- Pages like `/admin/simulations/[id]` → use ISR with `revalidate: 30`
- `video/page.tsx` → can be static since content is the same for all users (only progress differs)
- Use Next.js Partial Prerendering or incremental cache for admin dashboards

---

### Issue P-2: No request deduplication

**Files:** Multiple pages, e.g.:
- `admin/overview/page.tsx` — calls `getFreshSession()` (DB query), then queries users and companies separately
- `admin/settings/page.tsx` — calls `Promise.all([getFreshSession(), getDeadline(), daysUntilDeadline()])`
- `admin/users/page.tsx` — calls `getFreshSession()`, then fetches all users and companies

**Impact:** Each DB round-trip adds ~5–20ms latency. For a page with 3 separate queries, that's 15–60ms of pure network latency.

**Recommendation:**
- Wrap DB queries with `React.cache()` for request deduplication
- Combine related queries into single Prisma calls using `include`
- Example: instead of `prisma.videoProgress.findUnique()` + `prisma.phishingAttempt.findFirst()` on dashboard, use `prisma.user.findUnique({ include: { videoProgress: true, phishingAttempts: { take: 1, orderBy: ... } } })`

---

### Issue P-3: No `React.cache()` usage

**Files:** `lib/current-user.ts`, `lib/config.ts`, all pages

**Issue:** Functions like `getFreshSession()`, `getDeadline()`, and `daysUntilDeadline()` are called multiple times per page without caching. For example, `admin/overview/page.tsx` calls `getDeadline()` and `daysUntilDeadline()` separately, but `daysUntilDeadline()` internally calls `getDeadline()` again.

**Recommendation:**
```typescript
import { cache } from "react";
export const getCachedDeadline = cache(getDeadline);
```

This ensures that within a single render pass, the function runs only once.

---

### Issue P-4: Full-table scans in all admin pages

**Files:**
- `admin/users/page.tsx` — `prisma.user.findMany({ where: { role: "EMPLOYEE" } })` — all employees
- `admin/reports/page.tsx` — same full scan
- `admin/overview/page.tsx` — same full scan + `prisma.company.findMany()`

**Impact:** O(n) memory and latency. With 10,000 users, every admin page loads 10,000 rows from the database (some with joins to videoProgress and phishingAttempts).

**Recommendation:**
- **Admin overview:** Use Prisma aggregation or raw SQL with `GROUP BY` for stats instead of loading all rows
- **Admin users:** Implement DB-side pagination with `skip`/`take`
- **Admin reports:** Same as users — DB-side pagination + server-side search/filter
- For risk score computation, move to a database query or a materialized view

---

## 2. Query Optimization

### Issue P-5: Admin quiz page loads ALL answers

**Files:** `admin/quiz/page.tsx`
```typescript
const attempts = await prisma.phishingAttempt.findMany({ select: { answers: true } });
```

**Impact:** For 10,000 quiz attempts, this loads all answer JSON strings into memory just to compute per-scenario stats.

**Recommendation:**
- Compute stats at write time (store per-scenario results in a separate table or in the attempt record)
- Or use raw SQL aggregation:
  ```sql
  SELECT
    key AS scenario_id,
    COUNT(*) AS answered,
    SUM(CASE WHEN value = correct_answer THEN 1 ELSE 0 END) AS correct
  FROM phishing_attempts,
       jsonb_each_text(answers::jsonb) AS kv(key, value)
  GROUP BY key;
  ```
  (Requires changing `answers` column to `JSONB`)

---

### Issue P-6: Missing database indexes

**Fixed — indexes added on 2026-06-29.**

**Previously missing (now added):**
| Table | Column | Index Name | Status |
|---|---|---|---|
| `User` | `companyId` | `User_companyId_idx` | ✅ Added |
| `PhishingAttempt` | `userId` | `PhishingAttempt_userId_idx` | ✅ Added |

**Already existed (no action needed):**
| Table | Column | Index Name |
|---|---|---|
| `AuditLog` | `createdAt` | `AuditLog_createdAt_idx` |
| `SimulationCampaign` | `companyId` | `SimulationCampaign_companyId_idx` |
| `SimulationTarget` | `campaignId` | `SimulationTarget_campaignId_idx` |

---

## 3. Client-Side Performance

### Issue P-7: Redundant SW registration on every navigation

**File:** `src/components/ServiceWorkerRegister.tsx` — mounted in `RootLayout`

**Issue:** The service worker registration script runs on every page load. Service workers should only register once.

**Recommendation:**
- Guard with a module-level variable or use Next.js Service Worker via `public/sw.js` (already exists)
- Register only once:

```typescript
if (typeof window !== "undefined" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js");
  }, { once: true });
}
```

---

### Issue P-8: No code splitting on admin pages

**Issue:** All admin components (AddUserDialog, ExcelImportDialog, UsersTable) are eagerly imported.

**Recommendation:**
- Use `next/dynamic` for dialogs and modals that aren't visible on initial render:
```typescript
const AddUserDialog = dynamic(() => import("./AddUserDialog"));
```

---

### Issue P-9: Email sending blocks API response

**Files:**
- `src/app/api/admin/send-reminder/route.ts` — sends emails sequentially with `for` loop (not even Promise.all)
- `src/lib/actions/simulations.ts` — uses `Promise.allSettled` with batch of 20 (better, but still slow)

**Impact:** For 500 reminders, the API route blocks for potentially minutes.

**Recommendation:**
- Already improved in `simulations.ts` (batch of 20), but `send-reminder` route still uses sequential loop — fix to use same pattern
- Consider offloading to a queue (e.g., Vercel KV + waitUntil, or a background job)

---

### Issue P-10: No `loading.tsx` or `Suspense` boundaries

**Issue:** No page has a `loading.tsx` or Suspense fallback. Pages appear blank until fully rendered.

**Recommendation:**
- Add `loading.tsx` for admin pages (skeleton loaders)
- Use `Suspense` with fallbacks for slow data-fetching sections (e.g., stats cards on admin overview)

---

## 4. Bundle Size

### No bundle analysis available
Run `next build` and check the `.next/analyze` output to identify large dependencies.

**Suspected large dependencies:**
- `xlsx` (~500KB) — used only in `/api/admin/import-users` and `/api/admin/export-report`
  - Consider dynamic import in API routes
- `jspdf` (~200KB) — used in `CertificateDownloadButton` (client-side) and `lib/certificate.ts` (server-side)
- `html-to-image` (~100KB) — used only in client-side certificate download
- `@anthropic-ai/sdk` — only needed in `/api/admin/generate-scenarios`

**Recommendation:** All admin API dependencies should be tree-shaken automatically by Next.js, but verify with bundle analyzer.

---

## 5. Summary

| ID | Issue | Impact | Effort | Status |
|---|---|---|---|---|
| P-1 | All pages force-dynamic | High — full render every request | Medium | ⏳ Open |
| P-2 | No request deduplication | Medium — extra DB round-trips | Low | ⏳ Open |
| P-3 | No React.cache() usage | Medium — redundant function calls | Low | ✅ Partially fixed (getFreshSession only) |
| P-4 | Full-table scans in admin | High — O(n) memory per request | Medium | ⏳ Open |
| P-5 | Admin quiz loads ALL answers | Medium — unbounded memory | High | ⏳ Open |
| P-6 | Missing DB indexes | Medium — sequential scans | Low | ✅ Fixed |
| P-7 | Redundant SW registration | Low — minor CPU waste | Low | ⏳ Open |
| P-8 | No code splitting | Medium — larger initial bundle | Low | ⏳ Open |
| P-9 | Sequential email sending | High — slow API responses | Low | ⏳ Open |
| P-10 | No loading.tsx / Suspense | Medium — poor UX | Low | ⏳ Open |
