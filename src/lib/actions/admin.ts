"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { logAuditAs } from "@/lib/audit";

export async function setDeadline(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") throw new Error("Yetkisiz");

  const value = formData.get("deadline") as string;
  if (!value) return;

  // Seçilen günün sonuna ayarla (23:59:59) — son gün erkenden "geçti" görünmesin
  const iso = new Date(`${value}T23:59:59`).toISOString();

  await prisma.setting.upsert({
    where: { key: "training_deadline" },
    create: { key: "training_deadline", value: iso },
    update: { value: iso },
  });

  await logAuditAs(session, "deadline.update", `Varsayılan son tarih güncellendi: ${value}`);
  revalidatePath("/", "layout");
}
