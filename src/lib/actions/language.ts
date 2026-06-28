"use server";

import { revalidatePath } from "next/cache";
import { getSession, createSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function setLanguage(lang: "TR" | "EN") {
  const session = await getSession();
  if (!session) return;

  const newLang = lang === "EN" ? "EN" : "TR";

  await prisma.user.update({
    where: { id: session.userId },
    data: { language: newLang },
  });

  // Oturum çerezini yeni dille yeniden oluştur
  await createSession({
    userId: session.userId,
    email: session.email,
    name: session.name,
    role: session.role,
    language: newLang,
    companyId: session.companyId,
    companyName: session.companyName,
  });

  // Tüm arayüzü yeni dille yeniden render et
  revalidatePath("/", "layout");
}
