import { prisma } from "./prisma";

const FALLBACK_DEADLINE = new Date("2026-07-30T23:59:59");

/**
 * Son tarihi döndürür.
 * - companyId verilirse önce o şirketin kendi son tarihine bakılır.
 * - Şirket yoksa veya son tarihi tanımlı değilse global Setting kullanılır.
 * - O da yoksa sabit fallback döner.
 */
export async function getDeadline(companyId?: string | null): Promise<Date> {
  try {
    const [company, setting] = await Promise.all([
      companyId ? prisma.company.findUnique({
        where: { id: companyId },
        select: { deadline: true },
      }) : Promise.resolve(null),
      prisma.setting.findUnique({ where: { key: "training_deadline" } }),
    ]);
    if (company?.deadline) return new Date(company.deadline);
    if (setting?.value) return new Date(setting.value);
  } catch {
    // DB henüz hazır değilse fallback kullan
  }
  return FALLBACK_DEADLINE;
}

export async function daysUntilDeadline(companyId?: string | null): Promise<number> {
  const deadline = await getDeadline(companyId);
  return daysLeftFrom(deadline);
}

// Bir tarihe kaç gün kaldığını hesaplar (gün başlangıcına göre yuvarlar)
export function daysLeftFrom(deadline: Date): number {
  const diff = deadline.getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function deadlineFormatted(date: Date, locale: "tr" | "en" = "tr"): string {
  return date.toLocaleDateString(locale === "tr" ? "tr-TR" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// HTML <input type="date"> için YYYY-MM-DD formatı
export function deadlineToInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}
