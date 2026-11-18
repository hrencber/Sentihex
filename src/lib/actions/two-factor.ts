"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  createSession,
  deletePending2fa,
  getPending2fa,
  getSession,
} from "@/lib/session";
import {
  decryptTotpSecret,
  formatSecretForDisplay,
  generateTotpSecret,
  totpQrDataUrl,
  verifyTotpCode,
} from "@/lib/totp";
import { clearFailures, isFailureLimited, recordFailure } from "@/lib/rate-limit";

// Kod doğrulamada kaba kuvvet sınırı: 5 dakikada 5 hatalı deneme (başarılılar sayılmaz)
const FAIL_MAX = 5;
const FAIL_WINDOW_MS = 5 * 60 * 1000;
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

  // Kaba kuvvet koruması: kullanıcı başına 5 dk'da 5 HATALI deneme
  const rlKey = `2fa:${userId}`;
  if (isFailureLimited(rlKey, FAIL_MAX)) return { error: M.tooMany };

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
  if (counter === null) {
    recordFailure(rlKey, FAIL_WINDOW_MS);
    return { error: M.invalid };
  }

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
  clearFailures(rlKey);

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
    data: {
      totpSecret: null,
      totpPendingSecret: null,
      totpEnabled: false,
      totpEnabledAt: null,
      totpLastCounter: null,
    },
  });

  await logAuditAs(actor, "user.2fa_reset", `2FA sıfırlandı: ${user.email}`);
  revalidatePath(`/admin/users/${userId}`);
  return { success: true };
}

// ── Ayarlar: authenticator ekle / yenile / kaldır ─────────────────────────────
// Oturum açmış kullanıcının kendi 2FA kaydı. Yeni secret, yeni koddan doğrulanana
// kadar `totpPendingSecret`'ta bekler; aktif kayıt ancak doğrulamadan sonra değişir
// (yenileme yarıda kalırsa eski uygulama çalışmaya devam eder).

const SETTINGS_MSG = {
  TR: {
    noSession: "Oturum bulunamadı. Lütfen tekrar giriş yapın.",
    required: "Lütfen 6 haneli kodu girin.",
    currentInvalid: "Mevcut uygulamadaki kod hatalı veya süresi dolmuş.",
    newInvalid: "Kod hatalı. Yeni eklediğiniz hesaptaki güncel kodu girin.",
    tooMany: "Çok fazla hatalı deneme. Lütfen birkaç dakika sonra tekrar deneyin.",
    notEnabled: "İki adımlı doğrulama zaten kapalı.",
    noPending: "Kurulum süresi doldu. Lütfen baştan başlayın.",
  },
  EN: {
    noSession: "Session not found. Please sign in again.",
    required: "Please enter the 6-digit code.",
    currentInvalid: "The code from your current app is invalid or expired.",
    newInvalid: "Invalid code. Enter the current code from the newly added account.",
    tooMany: "Too many failed attempts. Please try again in a few minutes.",
    notEnabled: "Two-step verification is already off.",
    noPending: "Setup expired. Please start again.",
  },
} as const;

type SettingsResult = { error?: string; success?: boolean };

async function settingsContext() {
  const session = await getSession();
  const M = SETTINGS_MSG[session?.language === "EN" ? "EN" : "TR"];
  if (!session) return { M, session: null, user: null } as const;
  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  return { M, session, user } as const;
}

/**
 * Mevcut (aktif) authenticator kodunu doğrular ve sayacı tüketir (replay koruması).
 * Hata mesajı ya da null döner.
 */
async function consumeCurrentCode(
  user: { id: string; totpSecret: string | null; totpLastCounter: number | null },
  code: string,
  M: (typeof SETTINGS_MSG)["TR" | "EN"]
): Promise<string | null> {
  if (!/^\d{6}$/.test(code)) return M.required;
  if (!user.totpSecret) return M.notEnabled;
  const rlKey = `2fa:${user.id}`;
  if (isFailureLimited(rlKey, FAIL_MAX)) return M.tooMany;

  const counter = verifyTotpCode(decryptTotpSecret(user.totpSecret), code, user.totpLastCounter);
  if (counter === null) {
    recordFailure(rlKey, FAIL_WINDOW_MS);
    return M.currentInvalid;
  }

  const updated = await prisma.user.updateMany({
    where: { id: user.id, OR: [{ totpLastCounter: null }, { totpLastCounter: { lt: counter } }] },
    data: { totpLastCounter: counter },
  });
  if (updated.count !== 1) return M.currentInvalid;
  clearFailures(rlKey);
  return null;
}

/**
 * Ekleme / yenileme 1. adım: yeni secret üretir ve QR'ı döner.
 * 2FA zaten açıksa (yenileme) önce mevcut uygulamadaki kod doğrulanır.
 */
export async function beginTotpEnrollment(
  currentCode?: string
): Promise<SettingsResult & { qrDataUrl?: string; manualKey?: string }> {
  const { M, session, user } = await settingsContext();
  if (!session || !user) return { error: M.noSession };

  if (user.totpEnabled) {
    const err = await consumeCurrentCode(user, (currentCode ?? "").trim(), M);
    if (err) return { error: err };
  }

  const fresh = generateTotpSecret();
  await prisma.user.update({ where: { id: user.id }, data: { totpPendingSecret: fresh.encrypted } });

  return {
    success: true,
    qrDataUrl: await totpQrDataUrl(fresh.base32, user.email),
    manualKey: formatSecretForDisplay(fresh.base32),
  };
}

/** Ekleme / yenileme 2. adım: yeni uygulamadaki kodu doğrular ve kaydı etkinleştirir. */
export async function confirmTotpEnrollment(code: string): Promise<SettingsResult> {
  const { M, session, user } = await settingsContext();
  if (!session || !user) return { error: M.noSession };
  if (!user.totpPendingSecret) return { error: M.noPending };

  const token = (code ?? "").trim();
  if (!/^\d{6}$/.test(token)) return { error: M.required };
  const rlKey = `2fa:${user.id}`;
  if (isFailureLimited(rlKey, FAIL_MAX)) return { error: M.tooMany };

  const counter = verifyTotpCode(decryptTotpSecret(user.totpPendingSecret), token, null);
  if (counter === null) {
    recordFailure(rlKey, FAIL_WINDOW_MS);
    return { error: M.newInvalid };
  }
  clearFailures(rlKey);

  const wasEnabled = user.totpEnabled;
  // Koşullu: arada başka bir sekmede yeni bir kurulum başlatıldıysa eski QR'ın kodu geçmez
  const updated = await prisma.user.updateMany({
    where: { id: user.id, totpPendingSecret: user.totpPendingSecret },
    data: {
      totpSecret: user.totpPendingSecret,
      totpPendingSecret: null,
      totpEnabled: true,
      totpEnabledAt: new Date(),
      totpLastCounter: counter,
    },
  });
  if (updated.count !== 1) return { error: M.noPending };

  await logAuditAs(
    session,
    wasEnabled ? "auth.2fa_renewed" : "auth.2fa_enabled",
    wasEnabled ? "Authenticator (2FA) yenilendi (Ayarlar)" : "Authenticator (2FA) eklendi (Ayarlar)"
  );
  revalidatePath("/settings");
  revalidatePath("/admin/settings");
  return { success: true };
}

/** Yarıda bırakılan ekleme / yenilemeyi iptal eder (aktif kayıt etkilenmez). */
export async function cancelTotpEnrollment(): Promise<SettingsResult> {
  const session = await getSession();
  if (!session) return { success: true };
  await prisma.user.update({ where: { id: session.userId }, data: { totpPendingSecret: null } });
  return { success: true };
}

/**
 * Kullanıcının kendi 2FA kaydını kaldırır (mevcut kod ile onaylanır).
 * FOUNDER/ADMIN için 2FA girişte zorunlu olduğundan bir sonraki girişte yeniden kurulur.
 */
export async function disableTotp(currentCode: string): Promise<SettingsResult> {
  const { M, session, user } = await settingsContext();
  if (!session || !user) return { error: M.noSession };
  if (!user.totpEnabled) return { error: M.notEnabled };

  const err = await consumeCurrentCode(user, (currentCode ?? "").trim(), M);
  if (err) return { error: err };

  await prisma.user.update({
    where: { id: user.id },
    data: {
      totpSecret: null,
      totpPendingSecret: null,
      totpEnabled: false,
      totpEnabledAt: null,
      totpLastCounter: null,
    },
  });

  await logAuditAs(session, "auth.2fa_disabled", "Authenticator (2FA) kaldırıldı (Ayarlar)");
  revalidatePath("/settings");
  revalidatePath("/admin/settings");
  return { success: true };
}
