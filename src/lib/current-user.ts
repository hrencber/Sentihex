import { getSession, createSession, type SessionPayload } from "@/lib/session";
import { prisma } from "@/lib/prisma";

/**
 * Oturumu JWT'den okur, ardından kullanıcıyı DB'den TAZE çeker.
 * Admin bir kullanıcının adını/dilini değiştirdiğinde, eski JWT yerine
 * güncel veriyi döndürür ve çerezi sessizce yeniler.
 * Kullanıcı silinmişse null döner.
 */
export async function getFreshSession(): Promise<SessionPayload | null> {
  const startTime = performance.now();
  console.log("[PERF] getFreshSession START");

  const sessionStart = performance.now();
  const session = await getSession();
  const sessionDuration = performance.now() - sessionStart;
  console.log(`[PERF] getSession duration: ${sessionDuration.toFixed(2)}ms`);

  if (!session) {
    const totalDuration = performance.now() - startTime;
    console.log(`[PERF] getFreshSession END (no session): ${totalDuration.toFixed(2)}ms`);
    return null;
  }

  const dbStart = performance.now();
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
  const dbDuration = performance.now() - dbStart;
  console.log(`[PERF] prisma.user.findUnique duration: ${dbDuration.toFixed(2)}ms`);

  if (!user) {
    const totalDuration = performance.now() - startTime;
    console.log(`[PERF] getFreshSession END (user not found): ${totalDuration.toFixed(2)}ms`);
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
      const cookieStart = performance.now();
      await createSession(fresh);
      const cookieDuration = performance.now() - cookieStart;
      console.log(`[PERF] createSession (cookie update) duration: ${cookieDuration.toFixed(2)}ms`);
    } catch {
      // Render sırasında çerez yazılamıyorsa sorun değil; taze veriyi yine döndür
      console.log(`[PERF] createSession failed (non-fatal)`);
    }
  } else {
    console.log(`[PERF] Session unchanged, no cookie update needed`);
  }

  const totalDuration = performance.now() - startTime;
  console.log(`[PERF] getFreshSession END: ${totalDuration.toFixed(2)}ms`);

  return fresh;
}
