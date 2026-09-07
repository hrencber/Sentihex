"use server";

import bcrypt from "bcryptjs";
import { randomBytes, createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { deleteSession } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendPasswordResetEmail } from "@/lib/emails";
import { isSmtpAvailable } from "@/lib/smtp";
import { redirect } from "next/navigation";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function validatePassword(password: string, lang: "TR" | "EN"): string | null {
  if (password.length < 8) {
    return lang === "EN"
      ? "Password must be at least 8 characters."
      : "Şifre en az 8 karakter olmalıdır.";
  }
  if (!/\d/.test(password)) {
    return lang === "EN"
      ? "Password must contain at least one number."
      : "Şifre en az bir rakam içermelidir.";
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return lang === "EN"
      ? "Password must contain at least one special character."
      : "Şifre en az bir özel karakter içermelidir.";
  }
  return null;
}

export async function adminSendPasswordReset(
  userId: string
): Promise<{ error?: string; success?: boolean }> {
  const { assertAdmin } = await import("@/lib/auth/authorization");
  const session = await assertAdmin();

  const targetUser = await prisma.user.findUnique({
    where: { id: userId },
    include: { company: true },
  });
  if (!targetUser) return { error: "Kullanıcı bulunamadı." };

  if (session.role === "ADMIN" && targetUser.role !== "USER") {
    return { error: "Yalnızca kullanıcı hesaplarına şifre sıfırlama gönderebilirsiniz." };
  }

  if (!(await isSmtpAvailable(targetUser.company?.id))) {
    return { error: "SMTP ayarları eksik." };
  }

  const rateKey = `reset_req:${userId}`;
  if (!checkRateLimit(rateKey, 3, 60 * 60 * 1000)) {
    return { error: "Çok fazla şifre sıfırlama talebi. Lütfen daha sonra tekrar deneyin." };
  }

  await prisma.passwordResetToken.updateMany({
    where: { userId, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date(0) },
  });

  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  await prisma.passwordResetToken.create({
    data: { userId, tokenHash, expiresAt },
  });

  try {
    await sendPasswordResetEmail({
      name: targetUser.name,
      email: targetUser.email,
      token,
      language: targetUser.language,
      company: targetUser.company
        ? {
            name: targetUser.company.name,
            logoUrl: targetUser.company.logoUrl,
            primaryColor: targetUser.company.primaryColor,
            emailFrom: targetUser.company.emailFrom,
            deadline: targetUser.company.deadline,
            id: targetUser.company.id,
          }
        : null,
    });
  } catch (e) {
    console.error("Password reset e-postası gönderilemedi:", e);
    return { error: `E-posta gönderilemedi: ${(e as Error).message}` };
  }

  await logAudit({
    action: "password.reset_requested",
    actorEmail: session.email,
    actorName: session.name,
    detail: `Şifre sıfırlama talebi gönderildi: ${targetUser.email}`,
  });

  return { success: true };
}

/**
 * Self-servis "şifremi unuttum": login ekranından girilen e-postaya sıfırlama
 * bağlantısı gönderir. E-posta sızıntısını (enumeration) önlemek için, adres
 * kayıtlı olsun olmasın HER ZAMAN başarı döner. Rate-limit uygulanır.
 */
export async function requestPasswordReset(
  email: string,
  lang: "TR" | "EN"
): Promise<{ success: boolean }> {
  const normalized = (email || "").trim().toLowerCase();
  // Basit format kontrolü — geçersizse sessizce başarı dön
  if (!normalized || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized)) {
    return { success: true };
  }

  // IP yerine e-posta bazlı: aynı adrese saatte en fazla 3 istek
  if (!checkRateLimit(`reset_public:${normalized}`, 3, 60 * 60 * 1000)) {
    return { success: true };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: normalized },
      include: { company: true },
    });

    if (user && user.isActive && (await isSmtpAvailable(user.company?.id))) {
      // Önceki kullanılmamış token'ları geçersiz kıl
      await prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
        data: { usedAt: new Date(0) },
      });

      const token = randomBytes(32).toString("hex");
      const tokenHash = hashToken(token);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
      await prisma.passwordResetToken.create({ data: { userId: user.id, tokenHash, expiresAt } });

      await sendPasswordResetEmail({
        name: user.name,
        email: user.email,
        token,
        language: user.language,
        company: user.company
          ? {
              name: user.company.name,
              logoUrl: user.company.logoUrl,
              primaryColor: user.company.primaryColor,
              emailFrom: user.company.emailFrom,
              deadline: user.company.deadline,
              id: user.company.id,
            }
          : null,
      });

      await logAudit({
        action: "password.reset_requested",
        actorEmail: user.email,
        actorName: user.name,
        detail: `Self-servis şifre sıfırlama talebi (login ekranı)`,
      });
    }
  } catch (e) {
    console.error("Self-servis şifre sıfırlama gönderilemedi:", e);
  }

  // Her durumda başarı — enumeration önlenir
  return { success: true };
}

export async function resetPassword(
  prevState: unknown,
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const rawToken = formData.get("token") as string;
  const password = formData.get("password") as string;
  const confirm = formData.get("confirm") as string;
  const lang: "TR" | "EN" = (formData.get("lang") as string) === "EN" ? "EN" : "TR";

  if (!rawToken || !password || !confirm) {
    return { error: lang === "EN" ? "All fields are required." : "Tüm alanlar zorunludur." };
  }

  const pwError = validatePassword(password, lang);
  if (pwError) return { error: pwError };

  if (password !== confirm) {
    return { error: lang === "EN" ? "Passwords do not match." : "Şifreler eşleşmiyor." };
  }

  const rateKey = `reset_submit:${rawToken.slice(0, 8)}`;
  if (!checkRateLimit(rateKey, 5, 60 * 60 * 1000)) {
    return { error: lang === "EN" ? "Too many attempts. Please try again later." : "Çok fazla deneme. Lütfen daha sonra tekrar deneyin." };
  }

  const tokenHash = hashToken(rawToken);

  const record = await prisma.passwordResetToken.findFirst({
    where: { tokenHash },
    include: { user: true },
  });

  if (!record || record.usedAt !== null || record.expiresAt < new Date()) {
    return { error: lang === "EN" ? "Invalid or expired reset link." : "Geçersiz veya süresi dolmuş sıfırlama bağlantısı." };
  }

  const hashed = await bcrypt.hash(password, 10);

  await prisma.$transaction([
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: record.userId },
      data: { password: hashed, passwordChangedAt: new Date() },
    }),
  ]);

  await logAudit({
    action: "password.reset_completed",
    actorEmail: record.user.email,
    actorName: record.user.name,
    detail: "Şifre sıfırlama tamamlandı",
  });

  try {
    await deleteSession();
  } catch {
    // Session may not exist — that's fine
  }
  redirect("/login");
}

export async function validateResetToken(token: string): Promise<boolean> {
  if (!token) return false;
  const tokenHash = hashToken(token);
  const record = await prisma.passwordResetToken.findFirst({
    where: { tokenHash },
  });
  return !!(record && record.usedAt === null && record.expiresAt > new Date());
}
