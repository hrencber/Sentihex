import { prisma } from "@/lib/prisma";

// Admin tarafı eğitim istatistikleri: bir eğitimi kimlerin görmesi gerektiği ve
// kaçının tamamladığı. Görme kuralı kullanıcı tarafıyla aynıdır:
// şirket dili = eğitim dili VE (eğitim Genel'deyse herkes, değilse departmanı eşleşenler).

export type TrainingStats = { assigned: number; completed: number; inProgress: number };

type TrainingForStats = {
  id: string;
  language: string;
  departmentIds: string[];
  includesGeneral: boolean;
  videoIds: string[];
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
  for (const lang of new Set(trainings.map((t) => t.language))) byLang.set(lang, await employeesFor(lang));

  const allVideoIds = trainings.flatMap((t) => t.videoIds);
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
    const users = (byLang.get(t.language) ?? []).filter(
      (u) => t.includesGeneral || (u.departmentId && t.departmentIds.includes(u.departmentId))
    );
    let completed = 0;
    let inProgress = 0;
    for (const u of users) {
      const um = map.get(u.id);
      const done = t.videoIds.length > 0 && t.videoIds.every((v) => um?.get(v) === true);
      if (done) completed++;
      else if (t.videoIds.some((v) => um?.has(v))) inProgress++;
    }
    out.set(t.id, { assigned: users.length, completed, inProgress });
  }
  return out;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
