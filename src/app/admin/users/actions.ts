"use server";

import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/session";
import { sendWelcomeEmail } from "@/lib/emails";
import { isSmtpConfigured } from "@/lib/mail";
import { logAuditAs } from "@/lib/audit";

// Okunabilir geçici şifre üretir (yeniden gönderim için — orijinal düz metin
// hash'lendiği için geri alınamaz).
function generateTempPassword(): string {
  return "Pa" + randomBytes(6).toString("base64").replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) + "9!";
}

async function requireAdmin() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") throw new Error("Yetkisiz");
  return session;
}

type BulkResult = { error?: string; success?: boolean; count?: number };

/** Seçili çalışanları toplu siler (admin hesapları korunur). */
export async function bulkDeleteUsers(ids: string[]): Promise<BulkResult> {
  const actor = await requireAdmin();
  if (!ids.length) return { error: "Kullanıcı seçilmedi." };

  const res = await prisma.user.deleteMany({
    where: { id: { in: ids }, role: "EMPLOYEE" },
  });
  await logAuditAs(actor, "user.bulk_delete", `${res.count} kullanıcı toplu silindi`);
  revalidatePath("/admin/users");
  return { success: true, count: res.count };
}

/** Seçili çalışanların video + quiz ilerlemesini sıfırlar. */
export async function bulkResetProgress(ids: string[]): Promise<BulkResult> {
  const actor = await requireAdmin();
  if (!ids.length) return { error: "Kullanıcı seçilmedi." };

  await prisma.$transaction([
    prisma.phishingAttempt.deleteMany({ where: { userId: { in: ids } } }),
    prisma.videoProgress.deleteMany({ where: { userId: { in: ids } } }),
  ]);
  await logAuditAs(actor, "user.bulk_reset", `${ids.length} kullanıcının ilerlemesi sıfırlandı`);
  revalidatePath("/admin/users");
  return { success: true, count: ids.length };
}

/** Seçili çalışanları başka bir şirkete taşır. */
export async function bulkReassignCompany(ids: string[], companyId: string): Promise<BulkResult> {
  const actor = await requireAdmin();
  if (!ids.length) return { error: "Kullanıcı seçilmedi." };
  if (!companyId) return { error: "Şirket seçilmedi." };

  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) return { error: "Seçilen şirket bulunamadı." };

  const res = await prisma.user.updateMany({
    where: { id: { in: ids }, role: "EMPLOYEE" },
    data: { companyId },
  });
  await logAuditAs(actor, "user.bulk_move", `${res.count} kullanıcı "${company.name}" şirketine taşındı`);
  revalidatePath("/admin/users");
  return { success: true, count: res.count };
}

export async function addUser(prevState: unknown, formData: FormData) {
  const actor = await requireAdmin();
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const department = formData.get("department") as string;
  const language = (formData.get("language") as string) === "EN" ? "EN" : "TR";
  const companyId = (formData.get("companyId") as string) || null;
  // Şifre admin tarafından girilmez — güvenli rastgele üretilir, hoş geldin mailiyle iletilir
  const password = generateTempPassword();

  if (!name || !email) {
    return { error: "Ad ve e-posta zorunludur." };
  }
  if (!companyId) {
    return { error: "Lütfen bir şirket seçin." };
  }

  // Şirket gerçekten var mı?
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) {
    return { error: "Seçilen şirket bulunamadı." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "Bu e-posta adresi zaten kayıtlı." };
  }

  const hashed = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: {
      name,
      email,
      password: hashed,
      department: department || null,
      language,
      role: "EMPLOYEE",
      companyId,
    },
  });

  // Hoş geldin e-postasını HEMEN gönder (giriş bilgileri + eğitim linki).
  // after() yerine await: tüm ortamlarda güvenilir; hata kullanıcı oluşturmayı bozmaz.
  let emailSent = false;
  try {
    await sendWelcomeEmail({
      name,
      email,
      password,
      language,
      company: {
        name: company.name,
        logoUrl: company.logoUrl,
        primaryColor: company.primaryColor,
        emailFrom: company.emailFrom,
        deadline: company.deadline,
      },
    });
    emailSent = isSmtpConfigured();
  } catch (e) {
    console.error("Hoş geldin e-postası gönderilemedi:", e);
  }

  await logAuditAs(actor, "user.create", `Kullanıcı eklendi: ${email} (${company.name})`);

  revalidatePath("/admin/users");
  return { success: true, emailSent };
}

/**
 * Mevcut bir kullanıcıya hoş geldin mailini yeniden gönderir. Orijinal düz metin
 * şifre geri alınamadığı için YENİ bir geçici şifre üretir, kaydeder ve maile koyar.
 */
export async function resendWelcomeEmail(userId: string): Promise<{ error?: string; success?: boolean }> {
  const actor = await requireAdmin();
  if (!userId) return { error: "Kullanıcı bulunamadı." };

  if (!isSmtpConfigured()) {
    return { error: "SMTP ayarları eksik. .env dosyasına SMTP bilgilerini ekleyin." };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { company: true },
  });
  if (!user) return { error: "Kullanıcı bulunamadı." };
  if (user.role !== "EMPLOYEE") return { error: "Yalnızca çalışanlara gönderilebilir." };

  const tempPassword = generateTempPassword();
  await prisma.user.update({
    where: { id: userId },
    data: { password: await bcrypt.hash(tempPassword, 10) },
  });

  try {
    await sendWelcomeEmail({
      name: user.name,
      email: user.email,
      password: tempPassword,
      language: user.language,
      company: user.company
        ? {
            name: user.company.name,
            logoUrl: user.company.logoUrl,
            primaryColor: user.company.primaryColor,
            emailFrom: user.company.emailFrom,
            deadline: user.company.deadline,
          }
        : null,
    });
  } catch (e) {
    console.error("Hoş geldin e-postası yeniden gönderilemedi:", e);
    return { error: `Mail gönderilemedi: ${(e as Error).message}` };
  }

  await logAuditAs(actor, "user.resend_welcome", `Hoş geldin maili yeniden gönderildi: ${user.email}`);
  revalidatePath(`/admin/users/${userId}`);
  return { success: true };
}

export async function addAdmin(prevState: unknown, formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!name || !email || !password) {
    return { error: "Tüm alanlar zorunludur." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "Bu e-posta adresi zaten kayıtlı." };
  }

  const hashed = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: { name, email, password: hashed, role: "ADMIN" },
  });

  revalidatePath("/admin/users");
  return { success: true };
}
