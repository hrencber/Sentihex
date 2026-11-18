const store = new Map<string, { count: number; resetAt: number }>();

const CLEANUP_INTERVAL = 60_000;
let lastCleanup = Date.now();

function cleanup() {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL) return;
  lastCleanup = now;
  for (const [key, entry] of store) {
    if (entry.resetAt <= now) store.delete(key);
  }
}

// ── Yalnızca BAŞARISIZ denemeleri sayan sınırlama (2FA kodları için) ───────────
// checkRateLimit her çağrıyı sayar; doğru kod giren kullanıcı da sınıra takılırdı.

/** Bu anahtar için başarısız deneme sınırı aşıldı mı? (sayacı artırmaz) */
export function isFailureLimited(key: string, maxFailures: number): boolean {
  cleanup();
  const entry = store.get(key);
  return !!entry && entry.resetAt > Date.now() && entry.count >= maxFailures;
}

/** Başarısız denemeyi kaydeder. */
export function recordFailure(key: string, windowMs: number): void {
  const now = Date.now();
  const entry = store.get(key);
  if (!entry || entry.resetAt <= now) store.set(key, { count: 1, resetAt: now + windowMs });
  else entry.count++;
}

/** Başarılı denemeden sonra sayacı sıfırlar. */
export function clearFailures(key: string): void {
  store.delete(key);
}

export function checkRateLimit(key: string, maxAttempts: number, windowMs: number): boolean {
  cleanup();
  const now = Date.now();
  const existing = store.get(key);
  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= maxAttempts) return false;
  existing.count++;
  return true;
}
