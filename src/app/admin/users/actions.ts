"use server";

import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { sendWelcomeEmail } from "@/lib/emails";
import { isSmtpAvailable } from "@/lib/smtp";
import { createAccountSetupToken } from "@/lib/setup-token";
import { logAuditAs } from "@/lib/audit";
import { resolveDepartmentFields } from "@/lib/departments";
import { assertAdmin, assertFounder } from "@/lib/auth/authorization";
import type { Role } from "@/generated/prisma/client";

// Okunabilir geçici şifre üretir (yeniden gönderim için — orijinal düz metin
// hash'lendiği için geri alınamaz).
function generateTempPassword(): string {
  return "Pa" + randomBytes(6).toString("base64").replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) + "9!";
}

/** Verilen kullanıcı dışında en az bir aktif FOUNDER var mı? */
async function hasOtherActiveFounder(excludeUserId: string): Promise<boolean> {
  const count = await prisma.user.count({
    where: { role: "FOUNDER", isActive: true, id: { not: excludeUserId } },
  });
  return count > 0;
}

type BulkResult = { error?: string; success?: boolean; count?: number };

/** Seçili çalışanları toplu siler (admin hesapları korunur). */
export async function bulkDeleteUsers(ids: string[]): Promise<BulkResult> {
  const actor = await assertAdmin();
  if (!ids.length) return { error: "Kullanıcı seçilmedi." };

  const res = await prisma.user.deleteMany({
    where: { id: { in: ids }, role: "USER" },
  });
  await logAuditAs(actor, "user.bulk_delete", `${res.count} kullanıcı toplu silindi`);
  revalidatePath("/admin/users");
  return { success: true, count: res.count };
}

/** Seçili çalışanların video + quiz ilerlemesini sıfırlar. */
export async function bulkResetProgress(ids: string[]): Promise<BulkResult> {
  const actor = await assertAdmin();
  if (!ids.length) return { error: "Kullanıcı seçilmedi." };

  await prisma.$transaction([
    prisma.phishingAttempt.deleteMany({ where: { userId: { in: ids } } }),
    prisma.videoProgress.deleteMany({ where: { userId: { in: ids } } }),
  ]);
  await logAuditAs(actor, "user.bulk_reset", `${ids.length} kullanıcının ilerlemesi sıfırlandı`);
  revalidatePath("/admin/users");
  return { success: true, count: ids.length };
}

export type ProgressResetScope = "video" | "quiz" | "both";

/**
 * Tek bir kullanıcının Phishing Awareness ilerlemesini sıfırlar:
 * - "video": video izleme ilerlemesi (kullanıcı videoyu baştan izler)
 * - "quiz":  tüm quiz denemeleri (geçtiği deneme ve sertifika dahil; quiz'i yeniden çözer)
 * - "both":  ikisi birden — eğitim tamamen baştan başlar
 * ADMIN yalnızca çalışanları (USER), FOUNDER herkesi sıfırlayabilir.
 */
export async function resetUserProgress(
  userId: string,
  scope: ProgressResetScope
): Promise<{ error?: string; success?: boolean }> {
  const actor = await assertAdmin();
  const en = actor.language === "EN";
  if (scope !== "video" && scope !== "quiz" && scope !== "both")
    return { error: en ? "Invalid option." : "Geçersiz seçim." };

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, role: true } });
  if (!user) return { error: en ? "User not found." : "Kullanıcı bulunamadı." };
  if (actor.role !== "FOUNDER" && user.role !== "USER")
    return { error: en ? "You can only reset employee accounts." : "Yalnızca çalışan hesaplarını sıfırlayabilirsiniz." };

  const ops = [];
  if (scope !== "quiz") ops.push(prisma.videoProgress.deleteMany({ where: { userId } }));
  if (scope !== "video") ops.push(prisma.phishingAttempt.deleteMany({ where: { userId } }));
  await prisma.$transaction(ops);

  const what = scope === "both" ? "video + quiz" : scope;
  await logAuditAs(actor, "user.reset_progress", `İlerleme sıfırlandı (${what}): ${user.email}`);
  revalidatePath("/admin/users", "layout");
  revalidatePath("/admin");
  return { success: true };
}

/** Seçili çalışanları başka bir şirkete taşır. */
export async function bulkReassignCompany(ids: string[], companyId: string): Promise<BulkResult> {
  const actor = await assertAdmin();
  if (!ids.length) return { error: "Kullanıcı seçilmedi." };
  if (!companyId) return { error: "Şirket seçilmedi." };

  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) return { error: "Seçilen şirket bulunamadı." };

  const res = await prisma.user.updateMany({
    where: { id: { in: ids }, role: "USER" },
    data: { companyId },
  });
  await logAuditAs(actor, "user.bulk_move", `${res.count} kullanıcı "${company.name}" şirketine taşındı`);
  revalidatePath("/admin/users");
  return { success: true, count: res.count };
}

export async function addUser(prevState: unknown, formData: FormData) {
  const actor = await assertAdmin();
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const department = formData.get("department") as string;
  const language = (formData.get("language") as string) === "EN" ? "EN" : "TR";
  const companyId = (formData.get("companyId") as string) || null;
  const roleRaw = formData.get("role") as string;
  const requestedRole: Role = roleRaw === "ADMIN" ? "ADMIN" : "USER";
  // ADMIN can only create USER; FOUNDER can create any role
  const role: Role = actor.role === "FOUNDER" ? requestedRole : "USER";
  // Admin şifre girmez. Hesap, tahmin edilemez rastgele bir hash'le oluşturulur
  // (kullanıcı henüz giriş yapamaz); kullanıcı hoş geldin mailindeki "şifre belirle"
  // linkiyle kendi şifresini oluşturur. Düz metin şifre HİÇBİR yerde iletilmez.
  const password = generateTempPassword();

  if (!name || !email) {
    return { error: "Ad ve e-posta zorunludur." };
  }
  // Departman zorunlu — çalışan hangi eğitimleri göreceğini departmanından alır
  const deptFields = await resolveDepartmentFields(department);
  if (!deptFields.departmentId) {
    return { error: "Lütfen bir departman seçin." };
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
  const created = await prisma.user.create({
    data: {
      name,
      email,
      password: hashed,
      ...deptFields,
      language,
      role,
      companyId,
    },
    select: { id: true },
  });

  // Hoş geldin e-postasını HEMEN gönder ("şifre belirle" linki + eğitim bilgisi).
  // after() yerine await: tüm ortamlarda güvenilir; hata kullanıcı oluşturmayı bozmaz.
  let emailSent = false;
  try {
    const setupToken = await createAccountSetupToken(created.id);
    await sendWelcomeEmail({
      name,
      email,
      setupToken,
      language,
      company: {
        name: company.name,
        logoUrl: company.logoUrl,
        primaryColor: company.primaryColor,
        emailFrom: company.emailFrom,
        deadline: company.deadline,
        id: company.id,
      },
    });
    emailSent = await isSmtpAvailable(company.id);
  } catch (e) {
    console.error("Hoş geldin e-postası gönderilemedi:", e);
  }

  await logAuditAs(actor, "user.create", `Kullanıcı eklendi: ${email} (${company.name})`);

  revalidatePath("/admin/users");
  return { success: true, emailSent };
}

/**
 * Mevcut bir kullanıcıya hoş geldin mailini yeniden gönderir. Yeni bir "şifre
 * belirle" token'ı üretir ve maile koyar; kullanıcı kendi şifresini oluşturur.
 * Düz metin şifre iletilmez, mevcut şifre hash'i de değiştirilmez.
 */
export async function resendWelcomeEmail(userId: string): Promise<{ error?: string; success?: boolean }> {
  const actor = await assertAdmin();
  if (!userId) return { error: "Kullanıcı bulunamadı." };

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { company: true },
  });
  if (!user) return { error: "Kullanıcı bulunamadı." };
  if (user.role !== "USER") return { error: "Yalnızca çalışanlara gönderilebilir." };

  if (!(await isSmtpAvailable(user.company?.id))) {
    return { error: "SMTP ayarları eksik. E-posta gönderilemez." };
  }

  const setupToken = await createAccountSetupToken(userId);

  try {
    await sendWelcomeEmail({
      name: user.name,
      email: user.email,
      setupToken,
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
  } catch (e) {
    console.error("Hoş geldin e-postası yeniden gönderilemedi:", e);
    return { error: `Mail gönderilemedi: ${(e as Error).message}` };
  }

  await logAuditAs(actor, "user.resend_welcome", `Hoş geldin maili yeniden gönderildi: ${user.email}`);
  revalidatePath(`/admin/users/${userId}`);
  return { success: true };
}

export async function addAdmin(prevState: unknown, formData: FormData) {
  await assertFounder();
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

/** Admin tarafından kullanıcıya şifre sıfırlama e-postası gönderir. */
export async function adminResetPassword(
  userId: string
): Promise<{ error?: string; success?: boolean }> {
  const { adminSendPasswordReset } = await import("@/lib/actions/reset-password");
  return adminSendPasswordReset(userId);
}

/** Admin tarafından kullanıcı düzenleme. */
export async function editUser(
  userId: string,
  prevState: unknown,
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const actor = await assertAdmin();

  const targetUser = await prisma.user.findUnique({ where: { id: userId } });
  if (!targetUser) return { error: "Kullanıcı bulunamadı." };

  if (actor.role === "ADMIN" && targetUser.role !== "USER") {
    return { error: "Yalnızca kullanıcı hesaplarını düzenleyebilirsiniz." };
  }

  const name = formData.get("name") as string;
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const department = formData.get("department") as string;
  const position = formData.get("position") as string;
  const language = (formData.get("language") as string) === "EN" ? "EN" : "TR";
  const companyId = (formData.get("companyId") as string) || null;
  const isActive = formData.get("isActive") === "true";
  const roleRaw = formData.get("role") as string;

  if (!name || !email) {
    return { error: "Ad ve e-posta zorunludur." };
  }
  const deptFields = await resolveDepartmentFields(department);
  if (!deptFields.departmentId) {
    return { error: "Lütfen bir departman seçin." };
  }

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!EMAIL_REGEX.test(email)) {
    return { error: "Geçerli bir e-posta adresi girin." };
  }

  if (email !== targetUser.email) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return { error: "Bu e-posta adresi zaten kullanılıyor." };
    }
  }

  const updateData: Record<string, unknown> = {
    name,
    email,
    ...deptFields,
    position: position || null,
    language,
    companyId,
    isActive,
  };

  if (actor.role === "FOUNDER" && roleRaw) {
    const requestedRole =
      roleRaw === "FOUNDER" ? "FOUNDER" : roleRaw === "ADMIN" ? "ADMIN" : "USER";
    if (requestedRole !== targetUser.role) {
      if (targetUser.role === "FOUNDER" && !(await hasOtherActiveFounder(userId))) {
        return { error: "Son kurucu üye indirgenemez. Önce başka bir kurucu atayın." };
      }
      updateData.role = requestedRole;
    }
  }

  if (targetUser.role === "FOUNDER" && isActive === false && targetUser.isActive === true) {
    if (!(await hasOtherActiveFounder(userId))) {
      return { error: "Son kurucu üye devre dışı bırakılamaz. Önce başka bir kurucu atayın." };
    }
  }

  await prisma.user.update({
    where: { id: userId },
    data: updateData,
  });

  await logAuditAs(
    actor,
    "user.edit",
    `Kullanıcı düzenlendi: ${targetUser.email} → ${email}`
  );

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
  return { success: true };
}
