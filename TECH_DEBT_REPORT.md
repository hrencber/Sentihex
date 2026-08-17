# Technical Debt Report: Sentihex

---

## 1. Duplicated Code

### D-1: `requireAdmin()` guard — 3 copies

**Files:**
- `src/lib/actions/companies.ts:16-22`
- `src/lib/actions/simulations.ts:12-16`
- `src/app/admin/users/actions.ts:18-22`

**Code:**
```typescript
async function requireAdmin() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") throw new Error("Yetkisiz");
  return session;
}
```

**Impact:** Any change to the auth guard must be made in 3 places. Easy to miss during refactoring.

**Fix:** Extract to `src/lib/auth.ts`:
```typescript
export async function requireAdmin(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") throw new Error("Yetkisiz");
  return session;
}
```

---

### D-2: UsersTable.tsx ↔ ReportsTable.tsx — ~80% identical

**Files:**
- `src/app/admin/users/UsersTable.tsx` (~400 lines)
- `src/app/admin/reports/ReportsTable.tsx` (~400 lines)

**Shared code:**
- Search input + debounce logic
- Status filter dropdown
- Company filter
- Column definitions (name, email, department, video, quiz score, status)
- Pagination (25/page client-side)
- Row selection checkboxes
- "Select all" header checkbox
- Bulk action buttons (delete, reset, move company) — only in UsersTable
- Export to CSV logic

**Differences:**
- ReportsTable has: attempt number column, no company filter, no bulk actions
- UsersTable has: company column, bulk actions, company filter

**Fix:** Create a generic `DataTable` component that accepts:
- Column definitions (type-safe)
- Row data
- Optional: search, filters, pagination, selection, bulk actions
- Render UsersTable and ReportsTable as thin wrappers

---

### D-3: AppShell.tsx ↔ AdminShell.tsx — ~70% identical

**Files:**
- `src/components/AppShell.tsx` (~250 lines)
- `src/components/AdminShell.tsx` (~250 lines)

**Shared code:**
- Profile dropdown with click-outside handler
- User avatar initial extraction
- Sidebar toggle (mobile)
- Portal for modals
- Logout button
- `useSelectedLayoutSegment()` for active nav highlighting

**Differences:**
- AdminShell has admin-specific navigation items (Users, Reports, Simulations, etc.)
- AppShell has user-specific items (Dashboard, Video, Quiz)
- AdminShell has a company filter in the sidebar

**Fix:** Extract a shared `ProfileDropdown` component. Consider making the shell accept a `navItems` prop instead of duplicating the entire layout.

---

### D-4: Scattered i18n objects — 12+ copies

**Files with inline TR/EN definitions:**
| File | Object Name | Lines |
|---|---|---|
| `src/app/admin/users/[id]/page.tsx` | `PAGE_LABELS` | 52 |
| `src/app/admin/simulations/[id]/page.tsx` | `T` | 25 |
| `src/app/sim/[token]/page.tsx` | `T` | 51 |
| `src/app/admin/users/AddUserDialog.tsx` | `LABELS` | 30 |
| `src/app/admin/users/ExcelImportDialog.tsx` | `LABELS` | 30 |
| `src/app/admin/users/DeleteUserButton.tsx` | `LABELS` | 20 |
| `src/app/admin/users/ResendWelcomeButton.tsx` | `LABELS` | 20 |
| `src/app/admin/quiz/AiScenarioGenerator.tsx` | `T` | 38 |
| `src/app/admin/SendReminderButton.tsx` | `T` | 18 |
| `src/app/admin/ExportButton.tsx` | (inline) | 8 |
| `src/app/admin/reports/UsersTable.tsx` | `COL_LABELS` | 20 |
| `src/lib/quiz.ts` | `quizLabels` | 24 |

**Impact:**
- ~350 lines of duplicated translation definitions
- Adding a new language requires updating 12+ files
- Inconsistent naming: `T`, `LABELS`, `PAGE_LABELS`, `COL_LABELS`, `quizLabels`

**Fix:** Consolidate all translations into `src/lib/i18n.ts`. Create a type-safe system:
```typescript
export const adminUserDetailLabels = { TR: { ... }, EN: { ... } } as const;
export const simulationLabels = { TR: { ... }, EN: { ... } } as const;
```

---

### D-5: Status label maps in both `user-status.ts` and `risk.ts`

**Files:**
- `src/lib/user-status.ts` — `STATUS_LABELS`, `STATUS_LABELS_EN`, `getStatusLabels()`
- `src/lib/risk.ts` — `RISK_LABELS`, `RISK_STYLES`, `riskLabel()`

**Issue:** Both files follow the same pattern (TR/EN label map + accessor function). Inconsistent naming (`getStatusLabels` vs `riskLabel`).

**Fix:** Move label functions into `lib/i18n.ts` for consistency.

---

### D-6: `toLang()` defined in both `i18n.ts` and `quiz.ts`

**Files:**
- `src/lib/i18n.ts:3-5` — `export function toLang(value)`
- `src/lib/quiz.ts:12` — `export type Lang = "EN" | "TR"`

**Issue:** `toLang()` in `i18n.ts` converts a string to `Lang` type, but `Lang` is defined in `quiz.ts`. Both files export from each other (circular import risk).

**Fix:** Move `Lang` type to a shared types file (e.g., `lib/types.ts`).

---

## 2. Dead Code

### DC-1: `prisma.config.ts` (root)

**Location:** `./prisma.config.ts`

**Issue:** This file exists but is never referenced. `prisma generate` uses `prisma/schema.prisma` by default. Likely a remnant from an earlier Prisma version or misconfiguration.

**Fix:** Delete the file.

---

### DC-2: `tsconfig.tsbuildinfo` (root)

**Issue:** Build artifact committed to version control. Should be in `.gitignore`.

**Fix:** Delete from repo and add to `.gitignore`.

---

### DC-3: `@types/nodemailer` dependency

**Note:** Nodemailer v7 ships its own types (`@types/nodemailer` is redundant).

**Fix:** Remove from `devDependencies`.

---

### DC-4: `next-themes` dependency

**Issue:** `next-themes` is a dependency but no theme toggle UI exists. No import of `ThemeProvider` or `useTheme` found anywhere.

**Fix:** Remove or implement a theme toggle.

---

## 3. Inconsistencies & Anti-Patterns

### I-1: Mixed UI styling approaches

**Issue:** The codebase mixes:
- Tailwind CSS utility classes (majority)
- Inline `style` props (e.g., `CertificateDownloadButton.tsx`, `SimLandingPage` branded colors)
- CSS-in-JS via `<style>` tag (e.g., `CertificateDownloadButton.tsx` line 128)

**Fix:** Consolidate all styling to Tailwind classes. Use inline styles only for dynamic brand colors (primaryColor from DB).

---

### I-2: Mixed error handling patterns

**Issue:** Server actions return `{ error?: string; success?: boolean }` but some API routes return `{ error: string }` with status codes, while others return `{ ok: boolean }`. The frontend must handle all patterns.

**Fix:** Standardize on a single response type:
```typescript
type ApiResult<T = void> = { success: true; data?: T } | { success: false; error: string };
```

---

### I-3: Inconsistent filename conventions

**Issue:** Mix of:
- `kebab-case` (`send-reminder`, `deadline-reminders`)
- `PascalCase` components (`AddUserDialog`, `ExcelImportDialog`)
- `camelCase` utilities (`getFreshSession`, `daysUntilDeadline`)
- `SCREAMING_SNAKE_CASE` constants (`STATUS_LABELS`)

No issue — this is idiomatic React/TS. But within pages, some files are inconsistently named (e.g., `PdfReportButton` vs `SendReminderButton` both in same directory).

---

### I-4: `any` type usage

**Files:**
- `src/app/admin/quiz/AiScenarioGenerator.tsx:85` — `catch (e) { setError((e as Error).message) }`
- `src/app/admin/quiz/page.tsx:22` — `JSON.parse(a.answers)` returns `any`
- `src/lib/session.ts:20` — `payload as unknown as Record<string, unknown>`

**Fix:** Add proper error type narrowing and use `zod` or `json5` for type-safe JSON parsing.

---

## 4. Missing Infrastructure

### M-1: No test infrastructure

- No `jest`, `vitest`, or `playwright` configuration
- No `__tests__` directories
- No test scripts in `package.json`
- No CI/CD pipeline configuration (no `.github/workflows`)

**Impact:** Regression risk is high. No confidence when refactoring.

**Fix:** Add vitest + React Testing Library for unit tests, Playwright for E2E.

---

### M-2: No error boundaries

- No `error.tsx` in any route group
- No `global-error.tsx`
- Production errors will show Next.js default error page or white screen

**Fix:** Add error boundaries for `(user)/`, `admin/`, and root layout.

---

### M-3: No loading states

- No `loading.tsx` in any route group
- Pages appear blank during data fetching

**Fix:** Add skeleton loaders.

---

### M-4: No OpenAPI / API documentation

- All `/api/*` routes are undocumented
- No Swagger, no route types shared with frontend

**Fix:** Consider documenting API routes with comments or a tool like `next-share`.

---

## 5. Configuration Issues

### CF-1: ESLint config not verified

**File:** `eslint.config.mjs`

**Issue:** Not read during analysis. Need to verify it's properly configured for Next.js 16.

---

### CF-2: Environment variables without validation

**Issue:** No runtime environment variable validation. Missing `SESSION_SECRET` silently falls back to a weak default.

**Fix:** Add a startup validation:
```typescript
// lib/env.ts
export function validateEnv() {
  if (!process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET is required");
  }
}
```

---

## 6. Summary

| Category | Count | Notes |
|---|---|---|
| Duplicated Code | 6 groups | requireAdmin (3x), UsersTable/ReportsTable (~400 lines), Shells (~250 lines), i18n (12+ files), labels (2 files), toLang (2 files) |
| Dead Code | 4 items | prisma.config.ts, tsconfig.tsbuildinfo, @types/nodemailer, next-themes |
| Inconsistencies | 4 items | styling, error types, error handling, `any` types |
| Missing Infrastructure | 4 items | tests, error boundaries, loading states, API docs |
| Configuration | 2 items | env validation, ESLint check |

**Total items:** ~20 discrete tech debt items
