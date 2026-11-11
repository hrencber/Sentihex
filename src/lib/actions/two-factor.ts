"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  createSession,
  deletePending2fa,
  getPending2fa,
} from "@/lib/session";
import { decryptTotpSecret, verifyTotpCode } from "@/lib/totp";
import { checkRateLimit } from "@/lib/rate-limit";
import { logAudit, logAuditAs } from "@/lib/audit";
import { assertAdmin } from "@/lib/auth/authorization";

const MSG = {
  TR: {
    expired: "Oturum süresi doldu. Lütfen tekrar giriş yapın.",
    required: "Lütfen 6 haneli kodu girin.",
    invalid: "Kod hatalı veya süresi dolmuş. Uygulamadaki güncel kodu girin.",
    tooMany: "Çok fazla hatalı deneme. Lütfen birkaç dakika sonra tekrar deneyin.",
  },
  EN: {
    expired: "Your session has expired. Please sign in again.",
    required: "Please enter the 6-digit code.",
    invalid: "Invalid or expired code. Enter the current code from your app.",
    tooMany: "Too many failed attempts. Please try again in a few minutes.",
  },
} as const;

/**
 * Login'in 2. adımı: authenticator kodunu doğrular.
 * - Kullanıcının 2FA'sı henüz açık değilse (ilk kurulum) bu doğrulama kurulumu tamamlar.
 * - Başarılıysa tam oturum açılır ve role göre yönlendirilir.
 */
export async function verifyTwoFactor(
  prevState: unknown,
  formData: FormData
): Promise<{ error?: string; expired?: boolean }> {
  const lang: "TR" | "EN" = formData.get("lang") === "EN" ? "EN" : "TR";
  const M = MSG[lang];
  const code = String(formData.get("code") ?? "").trim();

  const pending = await getPending2fa();
  if (!pending) return { error: M.expired, expired: true };
  const { userId } = pending;
  if (!code) return { error: M.required };

  // Kaba kuvvet koruması: kullanıcı başına 5 dk'da 5 deneme
  if (!checkRateLimit(`2fa:${userId}`, 5, 5 * 60 * 1000)) {
    return { error: M.tooMany };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { company: { select: { name: true } } },
  });
  if (!user || !user.totpSecret) {
    await deletePending2fa();
    return { error: M.expired, expired: true };
  }

  const secret = decryptTotpSecret(user.totpSecret);
  const counter = verifyTotpCode(secret, code, user.totpLastCounter);
  if (counter === null) return { error: M.invalid };

  // Sayaç koşullu güncellenir: iki eşzamanlı istek aynı kodu kullanamaz
  const isSetup = !user.totpEnabled;
  const updated = await prisma.user.updateMany({
    where: {
      id: user.id,
      OR: [{ totpLastCounter: null }, { totpLastCounter: { lt: counter } }],
    },
    data: {
      totpLastCounter: counter,
      ...(isSetup ? { totpEnabled: true, totpEnabledAt: new Date() } : {}),
    },
  });
  if (updated.count !== 1) return { error: M.invalid };

  await deletePending2fa();
  await createSession({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    language: user.language === "EN" ? "EN" : "TR",
    companyId: user.companyId ?? null,
    companyName: user.company?.name ?? null,
  });

  const isAdmin = user.role === "FOUNDER" || user.role === "ADMIN";
  if (isSetup) {
    await logAudit({
      action: "auth.2fa_enabled",
      actorEmail: user.email,
      actorName: user.name,
      detail: "Authenticator (2FA) kuruldu",
    });
  }
  if (isAdmin) {
    await logAudit({ action: "auth.login", actorEmail: user.email, actorName: user.name, detail: "Yönetici girişi (2FA)" });
  }

  redirect(isAdmin ? "/admin" : "/dashboard");
}

/** 2FA ekranından vazgeçip giriş ekranına dön. */
export async function cancelTwoFactor() {
  await deletePending2fa();
  redirect("/login");
}

/**
 * Admin: kullanıcının authenticator kaydını sıfırlar (telefon kaybı vb.).
 * Kullanıcı bir sonraki girişinde yeni QR kodu okutarak yeniden kurar.
 * ADMIN yalnızca çalışanları (USER) sıfırlayabilir; yöneticileri yalnızca FOUNDER.
 */
export async function resetUserTwoFactor(userId: string): Promise<{ error?: string; success?: boolean }> {
  const actor = await assertAdmin();
  const lang = actor.language === "EN" ? "EN" : "TR";

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { error: lang === "EN" ? "User not found." : "Kullanıcı bulunamadı." };

  if (user.role !== "USER" && actor.role !== "FOUNDER") {
    return {
      error:
        lang === "EN"
          ? "Only a founder can reset an administrator's 2FA."
          : "Bir yöneticinin 2FA kaydını yalnızca kurucu sıfırlayabilir.",
    };
  }

  await prisma.user.update({
    where: { id: userId },
    data: { totpSecret: null, totpEnabled: false, totpEnabledAt: null, totpLastCounter: null },
  });

  await logAuditAs(actor, "user.2fa_reset", `2FA sıfırlandı: ${user.email}`);
  revalidatePath(`/admin/users/${userId}`);
  return { success: true };
}
