# Security Report: Sentihex

**Severity ratings:** 🔴 Critical · 🟡 High · 🟠 Medium · 🟢 Low
**Status:** All items require remediation before production deployment.

---

## 🔴 CRITICAL

### C-1: Live credentials committed to VCS

**Files:** `.env`, `.env.local`
**Evidence:**
```env
DATABASE_URL="postgresql://omnihex_owner:npg_Go3KTADs0FrN@ep-..."
SMTP_USER="jackbaniels@jackbanielscpa.com"
SMTP_PASS="Qt232323@"
```
`.env.local` also contains a Vercel OIDC JWT token.

**Impact:** Anyone with repo access (or who can view `git log`) has:
- Full read/write access to the production PostgreSQL database
- SMTP credentials to send email as the organization
- Vercel OIDC token for deployment API access

**Remediation (immediate):**
1. Rotate the Neon database password immediately (Neon Console → Settings → Reset password)
2. Change the SMTP password for `jackbaniels@jackbanielscpa.com`
3. Revoke the Vercel OIDC token (Vercel → Settings → Tokens)
4. Remove `.env` and `.env.local` from git history with `git filter-repo`
5. Add to `.gitignore` (already listed, but the damage is done in history)
6. Set all secrets as Vercel Environment Variables for production

---

### C-2: Weak hardcoded JWT secret fallback

**Files:** `src/lib/session.ts:5`, `src/proxy.ts:5`
```typescript
// Both files contain:
process.env.SESSION_SECRET || "phishing-awareness-secret-key-2024"
```

**Impact:** If `SESSION_SECRET` is not set in production (e.g., misconfigured Vercel env), any attacker can:
- Forge valid session tokens (HS256)
- Impersonate any user, including admins
- The secret is a low-entropy passphrase with a known year suffix

**Remediation:**
- Remove the fallback; crash at startup if `SESSION_SECRET` is missing
- Generate a strong 256-bit secret (e.g., `openssl rand -base64 32`)
- Set it as a Vercel Environment Variable

---

## 🟡 HIGH

### H-1: No rate limiting on login

**File:** `src/lib/actions/auth.ts`

**Issue:** The `login()` server action has no rate limiting — no IP-based throttling, no per-email attempt tracking, no exponential backoff.

**Impact:** Brute-force password attacks are possible. An attacker can try thousands of passwords per second.

**Remediation:**
- Add in-memory rate limiting (Map with IP → attempt count + timestamp)
- Or use Vercel KV / Upstash for distributed rate limiting
- Add account lockout after N failed attempts (e.g., 5 attempts → 15-minute cooldown)

---

### H-2: No server-side password validation

**File:** `src/components/ChangePasswordForm.tsx` (client component calling `changePassword()` server action)

**Issue:** The `changePassword()` server action only checks that `currentPassword` and `newPassword` are non-empty. The client imposes `minLength={8}` via HTML attribute, but this is trivially bypassed.

**Impact:** Users can set weak passwords (e.g., `"123"`).

**Remediation:**
- Add server-side validation: minimum 8 characters, at least one uppercase, one lowercase, one digit, one special character
- Reject common passwords (check against a list or use `owasp-common-passwords`)

---

### H-3: Weak temporary password generation

**File:** `src/app/admin/users/actions.ts:14-16`
```typescript
function generateTempPassword(): string {
  return "Pa" + randomBytes(6).toString("base64").replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) + "9!";
}
```

**Issue:** The generated password has:
- Fixed prefix `"Pa"` and suffix `"9!"`
- Only 8 alphanumeric characters of randomness
- Effective entropy: ~48 bits (less than a fully random 8-char password)

**Impact:** Predictable password structure reduces security. The fixed prefix/suffix makes dictionary attacks slightly easier.

**Remediation:**
- Generate fully random passwords (e.g., 12+ characters with full ASCII range)
- Or use a CSPRNG-based password generator library

---

### H-4: CRON_SECRET empty in `.env`

**File:** `.env`
```env
CRON_SECRET=
```

**Impact:** The cron endpoint at `src/app/api/cron/deadline-reminders/route.ts` falls back to admin session auth when `CRON_SECRET` is empty. Vercel Cron Jobs cannot pass a browser session cookie — the endpoint will always return 401 for Vercel-triggered cron jobs.

**Remediation:** Set a strong `CRON_SECRET` and ensure it's passed as a `Bearer` token from Vercel Cron Jobs.

---

### H-5: No HTTPS enforcement in middleware

**File:** `src/proxy.ts`

**Issue:** The middleware does not redirect HTTP to HTTPS. In production (Vercel) this is handled by the platform, but in self-hosted scenarios or misconfigured deployments, traffic could be intercepted.

**Remediation:** Add HTTPS redirect in middleware or rely on Vercel's built-in HTTPS (document the assumption).

---

### H-6: No input sanitization on simulation email body

**File:** `src/lib/actions/simulations.ts` — `sendSimCampaign()` inserts `bodyHtml` directly into emails

**Issue:** The campaign body HTML is admin-controlled, but if an admin account is compromised, the attacker can send arbitrary HTML emails including phishing links to all employees.

**Remediation:**
- Sanitize the HTML body (strip scripts, event handlers)
- Add a preview step before sending
- Require confirmation for campaigns with external links

---

## 🟠 MEDIUM

### M-1: No Content-Security-Policy headers

**File:** `next.config.ts`

**Issue:** No CSP is configured. This allows:
- Inline scripts and styles (though Next.js hashes these)
- Potential XSS vectors if user content is rendered

**Remediation:** Add CSP headers in `next.config.ts`:
```
Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:;
```

---

### M-2: Audit log is best-effort, silent fails

**File:** `src/lib/audit.ts:23-25`
```typescript
catch (e) {
  console.error("Denetim kaydı oluşturulamadı:", e);
}
```

**Issue:** When audit logging fails (e.g., DB connection issue), the error is only logged via `console.error`. No monitoring alert, no retry, no indication to the admin.

**Impact:** Audit trail gaps can go unnoticed for security investigations.

**Remediation:**
- Add a monitoring alert for audit log failures
- Consider a secondary log destination (e.g., file, external service)

---

### M-3: SameSite=Lax on session cookie

**File:** `src/lib/session.ts:29`

**Issue:** `sameSite: "lax"` allows the cookie to be sent on top-level GET navigations from external sites. For an admin panel, `sameSite: "strict"` would be safer.

**Impact:** CSRF on GET-based admin actions (though the app doesn't use GET for mutations).

**Remediation:** Change to `sameSite: "strict"` for the session cookie.

---

### M-4: DELETE user uses client fetch with no CSRF token

**File:** `DeleteUserButton.tsx` → `src/app/api/admin/users/[id]/route.ts`

**Issue:** The delete button makes a `DELETE /api/admin/users/${id}` fetch. Though it relies on the session cookie (which is httpOnly), there's no explicit CSRF token or confirmation beyond a browser `confirm()` dialog.

**Remediation:** Move user deletion to a Server Action (consistent with other mutations), or add a hidden CSRF token.

---

### M-5: No HSTS or security headers

**File:** `next.config.ts`

**Issue:** Missing headers:
- `Strict-Transport-Security`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`

**Remediation:** Add headers via `next.config.ts` `async headers()`.

---

### M-6: Prisma adapter exposes connection string

**File:** `src/lib/prisma.ts:14`
```typescript
adapter: new PrismaPg({ connectionString })
```

**Issue:** The full connection string (with password) is held in memory. Though this is standard practice, the password is exfiltratable through a memory dump.

**Impact:** Low (standard for Node.js ORMs).

---

### M-7: No rate limiting on API routes

**Files:** All API route handlers (`/api/admin/import-users`, `/api/admin/send-reminder`, etc.)

**Issue:** No request throttling on any API endpoint.

**Impact:** An attacker could flood the send-reminder endpoint, causing SMTP rate limits to be hit or excessive email costs.

**Remediation:** Add rate limiting middleware to all API routes.

---

## 🟢 LOW

### L-1: No brute-force protection on change-password

**File:** `src/lib/actions/auth.ts` — `changePassword()`

**Issue:** The change-password endpoint can be called repeatedly by a logged-in session.

**Mitigation:** The user must know the current password. Limited impact.

---

### L-2: Simulation form fields not server-validated

**File:** `src/app/sim/[token]/page.tsx` — fake login form

**Issue:** The form submits to `/api/sim/s/[token]` which doesn't read or store field values (by design), but the HTML fields have no validation.

**Impact:** None — the form is a phishing simulation, and the server intentionally ignores input values. This is documented with a security comment in the code.

---

### L-3: Service worker registered on every page

**File:** `ServiceWorkerRegister.tsx`

**Issue:** The service worker registration script runs on every page load. While not a direct security issue, it's a privacy consideration.

---

## Summary

| Severity | Count | Priority |
|---|---|---|
| 🔴 Critical | 2 | Fix immediately |
| 🟡 High | 6 | Fix before production |
| 🟠 Medium | 7 | Fix in current sprint |
| 🟢 Low | 3 | Consider for backlog |

**Total:** 18 findings

**Immediate action required:**
1. Rotate all leaked credentials (DB, SMTP, Vercel tokens)
2. Purge `.env` files from git history
3. Make `SESSION_SECRET` required with no fallback
