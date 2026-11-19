import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Calendar, Clock, PlayCircle, RotateCcw, Star, Trophy } from "lucide-react";
import { getFreshSession } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { signedVideoUrl } from "@/lib/blob";
import { formatMinutes, summarizeVideos, trainingText, visibleTrainingWhere } from "@/lib/trainings";
import { getT, motivationalQuotes, toLang } from "@/lib/i18n";
import { daysLeftFrom, deadlineFormatted } from "@/lib/config";
import TrainingPlayer from "@/components/TrainingPlayer";
import ConfettiEffect from "@/components/ConfettiEffect";
import CertificateButton from "@/components/CertificateButton";

/** Son 2 dakika içinde mi tamamlandı? (konfeti için) */
function finishedRecently(d: Date | undefined): boolean {
  return !!d && Date.now() - d.getTime() < 2 * 60 * 1000;
}

// Video eğitimi sayfası — Phishing eğitimi panosuyla (/dashboard) aynı görünüm:
// devam ederken başlık + son tarih bandı + oynatıcı; tamamlanınca kupa, yıldızlar,
// istatistik kartları, motivasyon sözü ve konfeti.
export default async function TrainingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ watch?: string }>;
}) {
  const session = await getFreshSession();
  if (!session) redirect("/login");
  const lang = toLang(session.language);
  const ui = lang === "EN" ? "EN" : "TR";
  const t = getT(session.language);
  const { id } = await params;
  const { watch } = await searchParams;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { departmentId: true, companyId: true },
  });
  if (!user) redirect("/login");

  // Yetki: yalnızca kullanıcının görebileceği (departman + Genel, şirket dili, yayında) eğitim
  const { where, videoWhere, lang: contentLang } = await visibleTrainingWhere(user);
  const found = await prisma.training.findFirst({
    where: { id, ...where },
    include: {
      videos: {
        where: videoWhere, // yalnızca çalışanın (şirketinin) dilindeki videolar
        orderBy: { sortOrder: "asc" },
        include: { progress: { where: { userId: session.userId } } },
      },
    },
  });
  if (!found) notFound();
  // Başlık/açıklama çalışanın içerik dilinde
  const training = { ...found, ...trainingText(found, contentLang) };

  const summary = summarizeVideos(training.videos);
  const totalSec = training.videos.reduce((a, v) => a + (v.durationSec ?? 0), 0);
  const completed = summary.status === "completed";

  // ── Tamamlandı görünümü (Phishing panosundaki tebrik ekranıyla aynı) ──
  if (completed && watch !== "1") {
    const lastCompletedAt = training.videos
      .map((v) => v.progress[0]?.completedAt)
      .filter((d): d is Date => !!d)
      .sort((a, b) => b.getTime() - a.getTime())[0];
    // Az önce tamamladıysa konfeti patlat
    const justFinished = finishedRecently(lastCompletedAt);
    const quotes = motivationalQuotes[lang];
    const quote = quotes[training.title.length % quotes.length];

    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-12 text-center">
        {justFinished && <ConfettiEffect />}
        <div className="mb-6 inline-flex h-24 w-24 items-center justify-center rounded-full border-4 border-yellow-200 bg-yellow-100">
          <Trophy className="h-12 w-12 text-yellow-500" />
        </div>
        <h1 className="mb-2 text-3xl font-bold text-slate-900">{t.congrats}</h1>
        <p className="mb-1 text-slate-500">
          {ui === "EN"
            ? `You have successfully completed the ${training.title} training.`
            : `${training.title} eğitimini başarıyla tamamladınız.`}
        </p>
        <div className="mb-8 mt-4 flex items-center justify-center gap-2">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className="h-6 w-6 fill-yellow-400 text-yellow-400" />
          ))}
        </div>

        <div className="mb-8 grid grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-2xl font-bold text-green-600">
              {summary.completedVideos}/{training.videos.length}
            </p>
            <p className="mt-1 text-sm text-slate-500">{ui === "EN" ? "Videos completed" : "Tamamlanan video"}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-2xl font-bold text-blue-600">{totalSec > 0 ? formatMinutes(totalSec, ui) : "—"}</p>
            <p className="mt-1 text-sm text-slate-500">{ui === "EN" ? "Training duration" : "Eğitim süresi"}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
          <p className="text-sm italic text-blue-700">&quot;{quote}&quot;</p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <CertificateButton
            label={ui === "EN" ? "Download Certificate" : "Sertifikayı İndir"}
            href={`/trainings/${training.id}/certificate`}
          />
          <Link
            href={`/trainings/${training.id}?watch=1`}
            className="inline-flex items-center gap-2 rounded-full border border-blue-300 bg-white px-6 py-2.5 text-sm font-medium text-blue-700 transition-all hover:bg-blue-50 hover:shadow-md"
          >
            <RotateCcw className="h-4 w-4" />
            {ui === "EN" ? "Watch the videos again" : "Videoları tekrar izle"}
          </Link>
        </div>
      </main>
    );
  }

  // ── Devam eden görünüm ──
  const videos = await Promise.all(
    training.videos.map(async (v) => {
      const p = v.progress[0];
      return {
        id: v.id,
        title: v.title,
        url: await signedVideoUrl(v.blobPathname).catch(() => null),
        durationSec: v.durationSec,
        positionSec: p?.positionSec ?? 0,
        maxSec: p?.maxSec ?? 0,
        watchedPct: p?.watchedPct ?? 0,
        completed: p?.completed ?? false,
      };
    })
  );

  const daysLeft = training.dueDate ? daysLeftFrom(training.dueDate) : null;
  const dueStr = training.dueDate ? deadlineFormatted(training.dueDate, lang === "TR" ? "tr" : "en") : null;
  const dueBg =
    daysLeft !== null && daysLeft <= 7
      ? "bg-red-50 border-red-200 text-red-700"
      : daysLeft !== null && daysLeft <= 14
        ? "bg-amber-50 border-amber-200 text-amber-700"
        : "bg-blue-50 border-blue-200 text-blue-700";

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">{training.title}</h1>
        {training.description && <p className="mt-1 text-slate-500">{training.description}</p>}
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <PlayCircle className="h-4 w-4" />
            {videos.length} video
          </span>
          {totalSec > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              {formatMinutes(totalSec, ui)}
            </span>
          )}
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
            {training.mandatory ? (ui === "EN" ? "Mandatory" : "Zorunlu") : ui === "EN" ? "Optional" : "İsteğe bağlı"}
          </span>
        </div>
      </div>

      {dueStr && !completed && (
        <div className={`mb-6 flex items-center gap-3 rounded-xl border px-4 py-3 ${dueBg}`}>
          <Calendar className="h-5 w-5 flex-shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{t.deadlineBannerTitle}</p>
            <p className="text-xs opacity-80">{dueStr}</p>
          </div>
          <span className="whitespace-nowrap text-sm font-bold">{t.deadlineDays(daysLeft!)}</span>
        </div>
      )}

      <TrainingPlayer videos={videos} initialVideoId={summary.resumeVideoId} ui={ui} />
    </main>
  );
}
