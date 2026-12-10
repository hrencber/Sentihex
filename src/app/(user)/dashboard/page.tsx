import { redirect } from "next/navigation";
import Link from "next/link";
import { getFreshSession } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import CertificateButton from "@/components/CertificateButton";
import {
  Trophy,
  PlayCircle,
  ClipboardList,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  Star,
  Calendar,
} from "lucide-react";

import { passThreshold } from "@/lib/quiz";
import { getT, motivationalQuotes, toLang } from "@/lib/i18n";
import { daysLeftFrom, deadlineFormatted } from "@/lib/config";
import { getPhishingSettings } from "@/lib/builtin-training";
import { computeBadges } from "@/lib/badges";
import BadgesGrid from "@/components/BadgesGrid";

export default async function DashboardPage() {
  const session = await getFreshSession();
  if (!session) redirect("/login");

  const t = getT(session.language);
  const lang = toLang(session.language);

  const [videoProgress, latestAttempt, dbUser] = await Promise.all([
    prisma.videoProgress.findUnique({ where: { userId: session.userId } }),
    prisma.phishingAttempt.findFirst({
      where: { userId: session.userId },
      // Geçilmiş deneme varsa o gösterilir: quiz'i tekrar çözüp kalan kişi tamamlamış sayılır
      orderBy: [{ passed: "desc" }, { completedAt: "desc" }],
    }),
    prisma.user.findUnique({ where: { id: session.userId }, select: { createdAt: true } }),
  ]);

  const videoWatched = videoProgress?.completed ?? false;
  const quizDone = !!latestAttempt;
  const quizPassed = latestAttempt?.passed ?? false;
  const quizCorrect = latestAttempt?.correct ?? 0;
  const quizTotal = latestAttempt?.total ?? 0;
  const attemptNo = latestAttempt?.attemptNo ?? 0;

  const quotes = motivationalQuotes[lang];
  const quote = quotes[attemptNo % quotes.length];
  // Son tarih eğitim bazlı: Phishing Awareness'ın kendi son tarihi (Admin > Eğitimler)
  const builtin = await getPhishingSettings();
  const deadline = builtin?.dueDate;
  const daysLeft = deadline ? daysLeftFrom(new Date(deadline)) : null;
  const deadlineStr = deadline ? deadlineFormatted(new Date(deadline), lang === "TR" ? "tr" : "en") : null;

  const badges = computeBadges({
    passed: quizPassed,
    correct: quizCorrect,
    total: quizTotal,
    attemptNo,
    videoCompleted: videoWatched,
    createdAt: dbUser?.createdAt ?? null,
    completedAt: latestAttempt?.completedAt ?? null,
  });

  if (videoWatched && quizPassed) {
    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-12 text-center">
        <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-yellow-100 mb-6 border-4 border-yellow-200">
          <Trophy className="w-12 h-12 text-yellow-500" />
        </div>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">{t.congrats}</h1>
        <p className="text-slate-500 mb-1">{t.trainingComplete}</p>
        <div className="flex items-center justify-center gap-2 mt-4 mb-8">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className="w-6 h-6 text-yellow-400 fill-yellow-400" />
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
            <p className="text-2xl font-bold text-green-600">{quizCorrect}/{quizTotal}</p>
            <p className="text-slate-500 text-sm mt-1">{t.correctAnswers}</p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
            <p className="text-2xl font-bold text-blue-600">{attemptNo}</p>
            <p className="text-slate-500 text-sm mt-1">{t.attemptCount}</p>
          </div>
        </div>

        {/* Tamamlayan kişi videoyu ve quiz'i kendi satırından tekrar yapabilir */}
        <div className="mb-8 space-y-3 text-left">
          <StepCard
            step={1}
            title={t.stepVideoTitle}
            description={t.stepVideoDesc}
            done
            completedLabel={t.completed}
            action={{ href: "/video", label: t.rewatchVideo, icon: "rewatch", variant: "outline" }}
          />
          <StepCard
            step={2}
            title={t.stepQuizTitle}
            description={t.stepQuizDesc}
            done
            correct={quizCorrect}
            total={quizTotal}
            correctLabel={t.correctOf}
            completedLabel={t.completed}
            link={{ href: "/quiz/results", label: lang === "EN" ? "See my answers" : "Cevaplarımı gör" }}
            action={{ href: "/quiz", label: t.retakeQuiz, icon: "quiz", variant: "outline" }}
          />
        </div>

        {badges.length > 0 && (
          <div className="mb-8 text-left">
            <h2 className="mb-3 text-sm font-semibold text-slate-700">{t.badgesTitle}</h2>
            <BadgesGrid badges={badges} lang={lang} />
          </div>
        )}

        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5">
          <p className="text-blue-700 italic text-sm">&quot;{quote}&quot;</p>
        </div>

        <div className="mt-6">
          <CertificateButton label={t.downloadCertificate} />
        </div>
      </main>
    );
  }

  const deadlineBg =
    daysLeft !== null && daysLeft <= 0
      ? "bg-red-50 border-red-200 text-red-700"
      : daysLeft !== null && daysLeft <= 7
      ? "bg-red-50 border-red-200 text-red-700"
      : daysLeft !== null && daysLeft <= 14
      ? "bg-amber-50 border-amber-200 text-amber-700"
      : "bg-blue-50 border-blue-200 text-blue-700";
  const deadlineIconColor =
    daysLeft !== null && daysLeft <= 14 && daysLeft > 0 ? "text-amber-500" : daysLeft !== null && daysLeft <= 0 ? "text-red-500" : "text-blue-500";

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">{t.greeting(session.name.split(" ")[0])}</h1>
        <p className="text-slate-500 mt-1">{t.dashSubtitle}</p>
      </div>

      {deadline && (
        <div className={`flex items-center gap-3 rounded-xl border px-4 py-3 mb-6 ${deadlineBg}`}>
          <Calendar className={`w-5 h-5 flex-shrink-0 ${deadlineIconColor}`} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">{t.deadlineBannerTitle}</p>
            <p className="text-xs opacity-80">{deadlineStr}</p>
          </div>
          <span className="text-sm font-bold whitespace-nowrap">{t.deadlineDays(daysLeft!)}</span>
        </div>
      )}

      <div className="space-y-4 mb-8">
        <StepCard
          step={1}
          title={t.stepVideoTitle}
          description={t.stepVideoDesc}
          done={videoWatched}
          progress={videoProgress?.watchedPct ?? 0}
          watchedLabel={t.watchedPctLabel}
          completedLabel={t.completed}
          action={
            videoWatched
              ? { href: "/video", label: t.rewatchVideo, icon: "rewatch", variant: "outline" }
              : { href: "/video", label: t.watchVideo, icon: "play", variant: "primary" }
          }
        />
        <StepCard
          step={2}
          title={t.stepQuizTitle}
          description={t.stepQuizDesc}
          done={quizPassed}
          locked={!videoWatched}
          correct={quizDone ? quizCorrect : undefined}
          total={quizDone ? quizTotal : undefined}
          failed={quizDone && !quizPassed}
          correctLabel={t.correctOf}
          completedLabel={t.completed}
          link={quizDone ? { href: "/quiz/results", label: lang === "EN" ? "See my answers" : "Cevaplarımı gör" } : undefined}
          action={
            !videoWatched
              ? undefined
              : !quizDone
                ? { href: "/quiz", label: t.startQuiz, icon: "quiz", variant: "primary" }
                : { href: "/quiz", label: t.retryQuiz, icon: "quiz", variant: "primary" }
          }
        />
      </div>

      {videoWatched && quizDone && !quizPassed && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-5">
          <div className="flex items-start gap-4">
            <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-red-700 font-medium">{t.quizFailedTitle(quizCorrect, quizTotal)}</p>
              <p className="text-red-600/80 text-sm mt-1">{t.quizFailedDesc(passThreshold(quizTotal, (builtin?.passPct ?? 70) / 100))}</p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

type StepAction = {
  href: string;
  label: string;
  icon: "play" | "rewatch" | "quiz";
  variant: "primary" | "outline";
};

function StepCard({
  step, title, description, done, locked, progress, correct, total, failed,
  watchedLabel, correctLabel, completedLabel, action, link,
}: {
  step: number; title: string; description: string; done: boolean;
  locked?: boolean; progress?: number; correct?: number; total?: number;
  failed?: boolean; watchedLabel?: (p: number) => string;
  correctLabel?: (c: number, t: number) => string; completedLabel: string;
  /** Satır içi işlem (izle / tekrar izle / quiz'e başla / tekrar çöz) */
  action?: StepAction;
  /** İkincil bağlantı (ör. son quiz cevaplarını gör) */
  link?: { href: string; label: string };
}) {
  const ActionIcon = action?.icon === "rewatch" ? RefreshCw : action?.icon === "quiz" ? ClipboardList : PlayCircle;
  return (
    <div
      className={`rounded-xl border p-5 flex flex-wrap items-center gap-4 transition-colors shadow-sm ${
        locked
          ? "bg-slate-100 border-slate-200 opacity-60"
          : done
          ? "bg-green-50 border-green-200"
          : failed
          ? "bg-red-50 border-red-200"
          : "bg-white border-slate-200"
      }`}
    >
      <div
        className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-sm ${
          done ? "bg-green-600 text-white" : failed ? "bg-red-600 text-white" : "bg-slate-200 text-slate-600"
        }`}
      >
        {done ? <CheckCircle2 className="w-5 h-5" /> : step}
      </div>
      <div className="flex-1 min-w-0">
        <p className={`font-medium ${done ? "text-green-700" : failed ? "text-red-700" : "text-slate-900"}`}>
          {title}
        </p>
        <p className="text-slate-500 text-sm mt-0.5">{description}</p>
        {progress !== undefined && !done && progress > 0 && (
          <div className="mt-2">
            <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
              <div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-slate-500 text-xs mt-1">{watchedLabel?.(Math.round(progress))}</p>
          </div>
        )}
        {correct !== undefined && total !== undefined && (
          <p className={`text-sm mt-1 font-medium ${failed ? "text-red-600" : "text-green-600"}`}>
            {correctLabel?.(correct, total)}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {done && (
          <span className="text-xs text-green-700 bg-green-100 border border-green-200 px-2 py-1 rounded-full whitespace-nowrap">
            {completedLabel}
          </span>
        )}
        {link && !locked && (
          <Link href={link.href} className="text-sm font-medium text-blue-700 hover:underline whitespace-nowrap">
            {link.label}
          </Link>
        )}
        {action && !locked && (
          <Link
            href={action.href}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
              action.variant === "primary"
                ? failed
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : "bg-blue-600 text-white hover:bg-blue-700"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <ActionIcon className="h-4 w-4" />
            {action.label}
          </Link>
        )}
      </div>
    </div>
  );
}
