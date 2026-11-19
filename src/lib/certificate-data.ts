import { prisma } from "@/lib/prisma";
import { summarizeVideos, visibleTrainingWhere, formatMinutes, trainingText } from "@/lib/trainings";

// Sertifika içeriği — dil/marka KULLANICININ arayüz diline göre DEĞİL, şirketine göre:
//   Waternet şirketi → Türkçe sertifika (Waternet logosu)
//   Purunity şirketi → İngilizce sertifika (Purunity logosu)
//   Diğer şirketler → şirketin eğitim dili (Company.language)
// Sertifika, tamamlanan eğitimin adını taşır (Phishing veya herhangi bir video eğitimi).

export type CertLang = "TR" | "EN";

export type CertificateData = {
  lang: CertLang;
  name: string;
  /** Sertifikadaki eğitim adı */
  programTitle: string;
  completedAt: Date;
  certNo: string;
  /** Tarih kutusunun yanında gösterilen ek bilgi (quiz puanı / video sayısı-süre) */
  highlight: { label: string; value: string; sub?: string };
  /** İndirilen dosya adı (uzantısız) */
  fileBase: string;
};

export function certLangForCompany(company: { name: string; language: string } | null | undefined): CertLang {
  const n = (company?.name ?? "").toLocaleLowerCase("tr-TR");
  if (n.includes("purunity")) return "EN";
  if (n.includes("waternet")) return "TR";
  return company?.language === "EN" ? "EN" : "TR";
}

const PHISHING_TITLE = {
  TR: "Phishing Farkındalık (Kimlik Avı) Eğitimi",
  EN: "Phishing Awareness Training",
} as const;

function slugify(s: string) {
  return (
    s
      .toLocaleLowerCase("tr-TR")
      .replace(/ı/g, "i")
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/[\s_]+/g, "-")
      .slice(0, 60) || "egitim"
  );
}

async function loadUser(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      departmentId: true,
      companyId: true,
      company: { select: { name: true, language: true } },
    },
  });
}

/** Phishing farkındalık eğitimi sertifikası (geçilen son quiz). Tamamlanmadıysa null. */
export async function getPhishingCertificate(userId: string): Promise<CertificateData | null> {
  const [user, attempt] = await Promise.all([
    loadUser(userId),
    prisma.phishingAttempt.findFirst({ where: { userId, passed: true }, orderBy: { completedAt: "desc" } }),
  ]);
  if (!user || !attempt) return null;
  const lang = certLangForCompany(user.company);
  const pct = Math.round((attempt.correct / Math.max(attempt.total, 1)) * 100);
  return {
    lang,
    name: user.name,
    programTitle: PHISHING_TITLE[lang],
    completedAt: attempt.completedAt,
    certNo: attempt.id.slice(0, 16).toUpperCase(),
    highlight: {
      label: lang === "EN" ? "Quiz Score" : "Quiz Puanı",
      value: `${attempt.correct}/${attempt.total}`,
      sub: lang === "EN" ? `${pct}%` : `%${pct}`,
    },
    fileBase: lang === "EN" ? "phishing-awareness-certificate" : "phishing-farkindalik-sertifika",
  };
}

/** Video eğitimi sertifikası — tüm videolar tamamlandıysa. Görme yetkisi yoksa / bitmediyse null. */
export async function getTrainingCertificate(userId: string, trainingId: string): Promise<CertificateData | null> {
  const user = await loadUser(userId);
  if (!user) return null;
  const { where, videoWhere } = await visibleTrainingWhere(user);
  const training = await prisma.training.findFirst({
    where: { id: trainingId, ...where },
    include: {
      videos: {
        where: videoWhere,
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          durationSec: true,
          progress: {
            where: { userId },
            select: { watchedPct: true, completed: true, updatedAt: true, completedAt: true },
          },
        },
      },
    },
  });
  if (!training) return null;
  const summary = summarizeVideos(training.videos);
  if (summary.status !== "completed") return null;

  const completedAt =
    training.videos
      .map((v) => v.progress[0]?.completedAt)
      .filter((d): d is Date => !!d)
      .sort((a, b) => b.getTime() - a.getTime())[0] ?? new Date();
  const lang = certLangForCompany(user.company);
  const totalSec = training.videos.reduce((a, v) => a + (v.durationSec ?? 0), 0);
  const n = training.videos.length;

  return {
    lang,
    name: user.name,
    programTitle: trainingText(training, lang).title,
    completedAt,
    // Kullanıcı + eğitim için sabit numara
    certNo: `${training.id.slice(-8)}${userId.slice(-8)}`.toUpperCase(),
    highlight: {
      label: lang === "EN" ? "Completed" : "Tamamlanan",
      value: lang === "EN" ? `${n} video${n === 1 ? "" : "s"}` : `${n} video`,
      sub: totalSec > 0 ? formatMinutes(totalSec, lang) : undefined,
    },
    fileBase: `${slugify(trainingText(training, lang).title)}-${lang === "EN" ? "certificate" : "sertifika"}`,
  };
}
