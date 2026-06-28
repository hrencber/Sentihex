import { prisma } from "./prisma";
import type { SessionPayload } from "./session";

/**
 * Denetim kaydı oluşturur. Asla hata fırlatmaz (best-effort) —
 * loglama başarısız olsa bile asıl işlem etkilenmez.
 */
export async function logAudit(entry: {
  action: string;
  actorEmail: string;
  actorName?: string | null;
  detail?: string | null;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        action: entry.action,
        actorEmail: entry.actorEmail,
        actorName: entry.actorName ?? null,
        detail: entry.detail ?? null,
      },
    });
  } catch (e) {
    console.error("Denetim kaydı oluşturulamadı:", e);
  }
}

/** Oturumdan aktör bilgisiyle kısa yol. */
export async function logAuditAs(
  session: Pick<SessionPayload, "email" | "name"> | null,
  action: string,
  detail?: string
): Promise<void> {
  if (!session) return;
  await logAudit({ action, actorEmail: session.email, actorName: session.name, detail });
}
