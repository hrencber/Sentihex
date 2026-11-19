import { prisma } from "@/lib/prisma";
import { getUserStatus, type StatusKey } from "@/lib/user-status";
import { contentLangForCompany, type ContentLang } from "@/lib/departments";

// Eğitim portalı: kullanıcının göreceği eğitimler ve ilerleme hesapları.
// Kural: kullanıcı, kendi departmanına + Genel departmanına atanmış,
// YAYINLANMIŞ ve şirketinin dilinde olan eğitimleri görür.

export type TrainingStatus = "not_started" | "in_progress" | "completed";

/** Video bu oranda izlenince tamamlanmış sayılır. */
export const VIDEO_COMPLETE_PCT = 95;

export type TrainingSummary = {
  id: string;
  title: string;
  description: string | null;
  mandatory: boolean;
  dueDate: Date | null;
  departmentKeys: string[];
  videoCount: number;
  completedVideos: number;
  totalDurationSec: number;
  pct: number; // 0-100
  status: TrainingStatus;
  lastActivityAt: Date | null;
  /** Kaldığı videonun id'si (devam et) */
  resumeVideoId: string | null;
};

type VideoWithProgress = {
  id: string;
  durationSec: number | null;
  progress: { watchedPct: number; completed: boolean; updatedAt: Date }[];
};

/** Bir eğitimin video ilerlemelerinden yüzde/durum hesabı (süreyle ağırlıklı). */
export function summarizeVideos(videos: VideoWithProgress[]) {
  let weighted = 0;
  let weightSum = 0;
  let completedVideos = 0;
  let lastActivityAt: Date | null = null;
  let resumeVideoId: string | null = null;

  for (const v of videos) {
    const p = v.progress[0];
    const w = Math.max(v.durationSec ?? 0, 1);
    const pct = p ? (p.completed ? 100 : Math.min(p.watchedPct, 100)) : 0;
    weighted += pct * w;
    weightSum += w;
    if (p?.completed) completedVideos++;
    if (p && (!lastActivityAt || p.updatedAt > lastActivityAt)) lastActivityAt = p.updatedAt;
    if (!resumeVideoId && !p?.completed) resumeVideoId = v.id;
  }

  const pct = videos.length === 0 ? 0 : Math.round(weighted / weightSum);
  const status: TrainingStatus =
    videos.length > 0 && completedVideos === videos.length
      ? "completed"
      : pct > 0 || completedVideos > 0
        ? "in_progress"
        : "not_started";

  return {
    pct: status === "completed" ? 100 : Math.min(pct, 99),
    status,
    completedVideos,
    lastActivityAt,
    resumeVideoId: resumeVideoId ?? videos[0]?.id ?? null,
  };
}

/** Kullanıcının departmanı + Genel departmanının id'leri. */
async function visibleDepartmentIds(departmentId: string | null): Promise<string[]> {
  const general = await prisma.department.findUnique({ where: { key: "general" }, select: { id: true } });
  return [general?.id, departmentId].filter((x): x is string => !!x);
}

/** Eğitimin sunulduğu diller: "TR" | "EN" | "BOTH" */
export function trainingLanguages(language: string): ContentLang[] {
  return language === "BOTH" ? ["TR", "EN"] : language === "EN" ? ["EN"] : ["TR"];
}

/** Eğitimin verilen dildeki başlık/açıklaması (eksikse diğer dile düşer). */
export function trainingText(
  t: { title: string; description: string | null; titleEn: string | null; descriptionEn: string | null },
  lang: string
): { title: string; description: string | null } {
  return lang === "EN"
    ? { title: t.titleEn || t.title, description: t.descriptionEn ?? t.description }
    : { title: t.title || t.titleEn || "", description: t.description ?? t.descriptionEn };
}

/** Kullanıcının görebileceği eğitimin where koşulu (detay sayfası yetki kontrolü için de kullanılır). */
export async function visibleTrainingWhere(user: { departmentId: string | null; companyId: string | null }) {
  const [lang, deptIds] = await Promise.all([
    contentLangForCompany(user.companyId),
    visibleDepartmentIds(user.departmentId),
  ]);
  return {
    lang,
    where: {
      published: true,
      // Şirket dilindeki sürümü olan eğitimler (tek dilli ya da iki dilli)
      language: { in: [lang, "BOTH"] },
      departments: { some: { departmentId: { in: deptIds } } },
    },
    /** Yalnızca çalışanın dilindeki videolar */
    videoWhere: { language: lang },
  };
}

export async function getUserTrainings(userId: string): Promise<{
  lang: ContentLang;
  trainings: TrainingSummary[];
}> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { departmentId: true, companyId: true },
  });
  if (!user) return { lang: "TR", trainings: [] };

  const { lang, where, videoWhere } = await visibleTrainingWhere(user);
  const rows = await prisma.training.findMany({
    where,
    orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
    include: {
      departments: { select: { department: { select: { key: true } } } },
      videos: {
        where: videoWhere,
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          durationSec: true,
          progress: { where: { userId }, select: { watchedPct: true, completed: true, updatedAt: true } },
        },
      },
    },
  });

  return {
    lang,
    trainings: rows.map((t) => {
      const s = summarizeVideos(t.videos);
      const text = trainingText(t, lang);
      return {
        id: t.id,
        title: text.title,
        description: text.description,
        mandatory: t.mandatory,
        dueDate: t.dueDate,
        departmentKeys: t.departments.map((d) => d.department.key),
        videoCount: t.videos.length,
        totalDurationSec: t.videos.reduce((a, v) => a + (v.durationSec ?? 0), 0),
        ...s,
      };
    }),
  };
}

/** Mevcut phishing farkındalık eğitiminin (video + quiz) portal kartı için özeti. */
export async function getPhishingSummary(userId: string): Promise<{
  status: StatusKey;
  pct: number;
  trainingStatus: TrainingStatus;
}> {
  const [videoProgress, attempt] = await Promise.all([
    prisma.videoProgress.findUnique({ where: { userId }, select: { watchedPct: true, completed: true } }),
    prisma.phishingAttempt.findFirst({
      where: { userId },
      orderBy: [{ passed: "desc" }, { completedAt: "desc" }],
      select: { passed: true },
    }),
  ]);
  const status = getUserStatus({ videoProgress, phishingAttempts: attempt ? [attempt] : [] });
  // Video yarı, quiz yarı ağırlık
  const videoPart = videoProgress?.completed ? 50 : Math.min(videoProgress?.watchedPct ?? 0, 100) / 2;
  const pct = status === "completed" ? 100 : Math.round(videoPart + (status === "failed" ? 25 : 0));
  const trainingStatus: TrainingStatus =
    status === "completed" ? "completed" : status === "not_started" ? "not_started" : "in_progress";
  return { status, pct, trainingStatus };
}

export function formatMinutes(totalSec: number, lang: string): string {
  const m = Math.max(1, Math.round(totalSec / 60));
  if (m < 60) return lang === "EN" ? `${m} min` : `${m} dk`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return lang === "EN" ? `${h} h${r ? ` ${r} min` : ""}` : `${h} sa${r ? ` ${r} dk` : ""}`;
}
