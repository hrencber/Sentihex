import { cache } from "react";
import { getSession, createSession, type SessionPayload } from "@/lib/session";
import { prisma } from "@/lib/prisma";

// Temporary: Track prisma.user.findUnique() calls per request
let requestQueryCount = 0;

/**
 * Oturumu JWT'den okur, ardından kullanıcıyı DB'den TAZE çeker.
 * Admin bir kullanıcının adını/dilini değiştirdiğinde, eski JWT yerine
 * güncel veriyi döndürür ve çerezi sessizce yeniler.
 * Kullanıcı silinmişse null döner.
 *
 * React.cache() ile sarılıdır, böylece aynı render geçişinde layout
 * ve sayfa tarafından iki kez çağrıldığında DB sorgusu tekrarlanmaz.
 */
async function getFreshSessionImpl(): Promise<SessionPayload | null> {
  const session = await getSession();

  if (!session) {
    return null;
  }

  // Temporary: Count database queries
  requestQueryCount++;
  console.log(`[VERIFY] prisma.user.findUnique() call #${requestQueryCount} during this request`);

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      language: true,
      companyId: true,
      company: { select: { name: true } },
    },
  });

  if (!user) {
    return null;
  }

  const fresh: SessionPayload = {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    language: user.language === "EN" ? "EN" : "TR",
    companyId: user.companyId ?? null,
    companyName: user.company?.name ?? null,
  };

  // Bir şey değiştiyse çerezi yenile
  if (
    fresh.name !== session.name ||
    fresh.email !== session.email ||
    fresh.role !== session.role ||
    fresh.language !== session.language ||
    fresh.companyId !== session.companyId ||
    fresh.companyName !== session.companyName
  ) {
    try {
      await createSession(fresh);
    } catch {
      // Render sırasında çerez yazılamıyorsa sorun değil; taze veriyi yine döndür
    }
  }

  return fresh;
}

/**
 * Request-scoped memoized version of getFreshSessionImpl.
 * Within a single request, multiple calls return the same memoized result.
 * Eliminates duplicate database queries during layout + page rendering.
 * Uses React's cache() API, which is request-scoped and secure.
 */
export const getFreshSession = cache(getFreshSessionImpl);

// Temporary: Export function to report query count and reset for next request
export function getQueryCountAndReset(): number {
  const count = requestQueryCount;
  requestQueryCount = 0; // Reset for next request
  return count;
}
