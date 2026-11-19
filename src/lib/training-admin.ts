import { prisma } from "@/lib/prisma";

// Admin tarafı eğitim istatistikleri: bir eğitimi kimlerin görmesi gerektiği ve
// kaçının tamamladığı. Görme kuralı kullanıcı tarafıyla aynıdır:
// eğitim şirketin dilinde sunuluyor (TR / EN / BOTH) VE (Genel'deyse herkes, değilse departmanı
// eşleşenler). Tamamlama: çalışanın dilindeki tüm videolar izlenmiş.

export type TrainingStats = { assigned: number; completed: number; inProgress: number };

type TrainingForStats = {
  id: string;
  language: string; // "TR" | "EN" | "BOTH"
  departmentIds: string[];
  includesGeneral: boolean;
  videos: { id: string; language: string }[];
};

/** Çalışanlar (USER, aktif) — eğitim atama hedefi. */
async function employeesFor(language: string) {
  return prisma.user.findMany({
    where: {
      role: "USER",
      isActive: true,
      // Şirketi olmayan kullanıcı TR içerik görür (contentLangForCompany ile aynı kural)
      ...(language === "EN"
        ? { company: { language: "EN" } }
        : { OR: [{ companyId: null }, { company: { language: "TR" } }] }),
    },
    select: { id: true, departmentId: true },
  });
}

export async function statsForTrainings(trainings: TrainingForStats[]): Promise<Map<string, TrainingStats>> {
  const out = new Map<string, TrainingStats>();
  if (trainings.length === 0) return out;

  const byLang = new Map<string, Awaited<ReturnType<typeof employeesFor>>>();
  for (const lang of ["TR", "EN"]) {
    if (trainings.some((t) => t.language === lang || t.language === "BOTH")) byLang.set(lang, await employeesFor(lang));
  }

  const allVideoIds = trainings.flatMap((t) => t.videos.map((v) => v.id));
  const progress = allVideoIds.length
    ? await prisma.trainingVideoProgress.findMany({
        where: { videoId: { in: allVideoIds } },
        select: { userId: true, videoId: true, completed: true },
      })
    : [];
  // userId → videoId → completed
  const map = new Map<string, Map<string, boolean>>();
  for (const p of progress) {
    if (!map.has(p.userId)) map.set(p.userId, new Map());
    map.get(p.userId)!.set(p.videoId, p.completed);
  }

  for (const t of trainings) {
    const langs = t.language === "BOTH" ? ["TR", "EN"] : [t.language];
    let assigned = 0;
    let completed = 0;
    let inProgress = 0;
    for (const lang of langs) {
      const ids = t.videos.filter((v) => v.language === lang).map((v) => v.id);
      const users = (byLang.get(lang) ?? []).filter(
        (u) => t.includesGeneral || (u.departmentId && t.departmentIds.includes(u.departmentId))
      );
      assigned += users.length;
      for (const u of users) {
        const um = map.get(u.id);
        const done = ids.length > 0 && ids.every((v) => um?.get(v) === true);
        if (done) completed++;
        else if (ids.some((v) => um?.has(v))) inProgress++;
      }
    }
    out.set(t.id, { assigned, completed, inProgress });
  }
  return out;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
