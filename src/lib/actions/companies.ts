"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { logAuditAs } from "@/lib/audit";
import { assertFounder } from "@/lib/auth/authorization";

type ActionResult = { error?: string; success?: boolean };

function parseDeadline(value: string): Date {
  // Seçilen günün sonuna ayarla (23:59:59) — son gün erkenden "geçti" görünmesin
  return new Date(`${value}T23:59:59`);
}

export async function createCompany(prevState: unknown, formData: FormData): Promise<ActionResult> {
  const actor = await assertFounder();

  const name = (formData.get("name") as string)?.trim();
  const logoUrl = (formData.get("logoUrl") as string)?.trim() || null;
  const primaryColor = (formData.get("primaryColor") as string)?.trim() || "#2563eb";
  const emailFrom = (formData.get("emailFrom") as string)?.trim() || null;
  const deadlineRaw = (formData.get("deadline") as string)?.trim();

  if (!name) {
    return { error: "Şirket adı zorunludur." };
  }
  if (!deadlineRaw) {
    return { error: "Eğitim son tarihi zorunludur." };
  }

  const deadline = parseDeadline(deadlineRaw);

  const existing = await prisma.company.findUnique({ where: { name } });
  if (existing) {
    return { error: "Bu isimde bir şirket zaten var." };
  }

  await prisma.company.create({
    data: { name, logoUrl, primaryColor, emailFrom, deadline },
  });

  await logAuditAs(actor, "company.create", `Şirket oluşturuldu: ${name}`);
  revalidatePath("/admin/companies");
  return { success: true };
}

export async function updateCompany(prevState: unknown, formData: FormData): Promise<ActionResult> {
  const actor = await assertFounder();

  const id = formData.get("id") as string;
  const name = (formData.get("name") as string)?.trim();
  const logoUrl = (formData.get("logoUrl") as string)?.trim() || null;
  const primaryColor = (formData.get("primaryColor") as string)?.trim() || "#2563eb";
  const emailFrom = (formData.get("emailFrom") as string)?.trim() || null;
  const deadlineRaw = (formData.get("deadline") as string)?.trim();

  if (!id) return { error: "Şirket bulunamadı." };
  if (!name) return { error: "Şirket adı zorunludur." };
  if (!deadlineRaw) return { error: "Eğitim son tarihi zorunludur." };

  const deadline = parseDeadline(deadlineRaw);

  // Aynı isimde başka bir şirket var mı?
  const clash = await prisma.company.findFirst({ where: { name, NOT: { id } } });
  if (clash) {
    return { error: "Bu isimde bir şirket zaten var." };
  }

  await prisma.company.update({
    where: { id },
    data: { name, logoUrl, primaryColor, emailFrom, deadline },
  });

  await logAuditAs(actor, "company.update", `Şirket güncellendi: ${name}`);
  revalidatePath("/admin/companies");
  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteCompany(id: string): Promise<ActionResult> {
  const actor = await assertFounder();

  if (!id) return { error: "Şirket bulunamadı." };

  const company = await prisma.company.findUnique({ where: { id }, select: { name: true } });
  const userCount = await prisma.user.count({ where: { companyId: id } });
  if (userCount > 0) {
    return {
      error: `Bu şirkete bağlı ${userCount} kullanıcı var. Önce kullanıcıları taşıyın veya silin.`,
    };
  }

  await prisma.company.delete({ where: { id } });

  await logAuditAs(actor, "company.delete", `Şirket silindi: ${company?.name ?? id}`);
  revalidatePath("/admin/companies");
  return { success: true };
}
