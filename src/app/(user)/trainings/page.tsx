import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Globe2,
  FolderOpen,
  PlayCircle,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { getFreshSession } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { departmentName } from "@/lib/departments";
import {
  formatMinutes,
  getPhishingSummary,
  getUserTrainings,
  type TrainingStatus,
  type TrainingSummary,
} from "@/lib/trainings";

type Card = {
  key: string;
  href: string;
  title: string;
  description: string | null;
  pct: number;
  status: TrainingStatus;
  mandatory: boolean;
  dueDate: Date | null;
  meta: string[];
  builtIn?: boolean;
  lastActivityAt: Date | null;
};

const T = {
  TR: {
    title: "Eğitimlerim",
    hello: (n: string) => `Merhaba ${n}`,
    sub: "Size atanan eğitimler ve ilerlemeniz",
    overall: "Genel ilerleme",
    ofTrainings: (c: number, t: number) => `${c}/${t} eğitim tamamlandı`,
    inProgress: "Devam eden",
    completed: "Tamamlanan",
    overdue: "Süresi geçen",
    continue: "Kaldığın yerden devam et",
    general: "Genel",
    generalSub: "Tüm çalışanlara yönelik eğitimler",
    deptSub: "Departmanınıza özel eğitimler",
    noDept: "Henüz bir departmana atanmadınız. Departman eğitimleriniz atandığınızda burada görünecek.",
    noDeptTrainings: "Departmanınız için henüz eğitim yayınlanmadı.",
    status: { not_started: "Başlanmadı", in_progress: "Devam ediyor", completed: "Tamamlandı" },
    cta: { not_started: "Başla", in_progress: "Devam et", completed: "Tekrar izle" },
    mandatory: "Zorunlu",
    optional: "İsteğe bağlı",
    due: "Son tarih",
    overdueBadge: "Süresi geçti",
    soonBadge: (d: number) => (d === 0 ? "Bugün son gün" : `${d} gün kaldı`),
    videos: (n: number) => `${n} video`,
    builtIn: "Phishing Farkındalık Eğitimi",
    builtInDesc: "Video + quiz. Tamamlayınca sertifikanızı indirebilirsiniz.",
    quiz: "Video + quiz",
    allDone: "Tüm zorunlu eğitimlerinizi tamamladınız. Harika iş!",
  },
  EN: {
    title: "My Trainings",
    hello: (n: string) => `Hello ${n}`,
    sub: "Trainings assigned to you and your progress",
    overall: "Overall progress",
    ofTrainings: (c: number, t: number) => `${c}/${t} trainings completed`,
    inProgress: "In progress",
    completed: "Completed",
    overdue: "Overdue",
    continue: "Continue where you left off",
    general: "General",
    generalSub: "Trainings for all employees",
    deptSub: "Trainings for your department",
    noDept: "You haven't been assigned to a department yet. Your department trainings will appear here once you are.",
    noDeptTrainings: "No trainings have been published for your department yet.",
    status: { not_started: "Not started", in_progress: "In progress", completed: "Completed" },
    cta: { not_started: "Start", in_progress: "Continue", completed: "Watch again" },
    mandatory: "Mandatory",
    optional: "Optional",
    due: "Due",
    overdueBadge: "Overdue",
    soonBadge: (d: number) => (d === 0 ? "Due today" : `${d} days left`),
    videos: (n: number) => `${n} video${n === 1 ? "" : "s"}`,
    builtIn: "Phishing Awareness Training",
    builtInDesc: "Video + quiz. Download your certificate when you complete it.",
    quiz: "Video + quiz",
    allDone: "You've completed all your mandatory trainings. Great job!",
  },
} as const;

const STATUS_STYLE: Record<TrainingStatus, string> = {
  not_started: "bg-slate-100 text-slate-600",
  in_progress: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
};

function daysUntil(d: Date) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  // Son tarih o günün 23:59'u: bugün → 0, yarın → 1, dün → -1
  return Math.floor((d.getTime() - start.getTime()) / 86_400_000);
}

function ProgressRing({ pct }: { pct: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90">
      <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth="12" className="text-white/20" />
      <circle
        cx="60"
        cy="60"
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c - (c * pct) / 100}
        className="text-white transition-all"
      />
    </svg>
  );
}

function TrainingCard({ card, ui }: { card: Card; ui: "TR" | "EN" }) {
  const t = T[ui];
  const days = card.dueDate ? daysUntil(card.dueDate) : null;
  const overdue = days !== null && days < 0 && card.status !== "completed";
  const soon = days !== null && days >= 0 && days <= 7 && card.status !== "completed";
  const dateStr = card.dueDate?.toLocaleDateString(ui === "EN" ? "en-GB" : "tr-TR", { day: "numeric", month: "short" });

  return (
    <Link
      href={card.href}
      className={`group flex flex-col rounded-2xl border bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
        overdue ? "border-red-200" : "border-slate-200 hover:border-blue-300"
      }`}
    >
      <div className="mb-3 flex items-start gap-3">
        <div
          className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ${
            card.status === "completed"
              ? "bg-green-100 text-green-600"
              : card.builtIn
                ? "bg-amber-100 text-amber-700"
                : "bg-blue-100 text-blue-600"
          }`}
        >
          {card.status === "completed" ? (
            <CheckCircle2 className="h-5 w-5" />
          ) : card.builtIn ? (
            <ShieldAlert className="h-5 w-5" />
          ) : (
            <PlayCircle className="h-5 w-5" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-snug text-slate-900 group-hover:text-blue-700">{card.title}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLE[card.status]}`}>
              {t.status[card.status]}
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
              {card.mandatory ? t.mandatory : t.optional}
            </span>
            {overdue && (
              <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-medium text-red-700">{t.overdueBadge}</span>
            )}
            {soon && days !== null && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                {t.soonBadge(days)}
              </span>
            )}
          </div>
        </div>
      </div>

      {card.description && <p className="mb-3 line-clamp-2 text-sm text-slate-500">{card.description}</p>}

      <div className="mt-auto space-y-3">
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
          {card.meta.map((m) => (
            <span key={m} className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {m}
            </span>
          ))}
          {dateStr && (
            <span className={`inline-flex items-center gap-1 ${overdue ? "font-medium text-red-600" : ""}`}>
              <CalendarDays className="h-3.5 w-3.5" />
              {t.due}: {dateStr}
            </span>
          )}
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-slate-400">%{card.pct}</span>
            <span className="font-medium text-blue-600 group-hover:underline">{t.cta[card.status]} →</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${card.status === "completed" ? "bg-green-500" : "bg-blue-600"}`}
              style={{ width: `${card.pct}%` }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}

export default async function TrainingsPage() {
  const session = await getFreshSession();
  if (!session) redirect("/login");
  const ui = session.language === "EN" ? "EN" : "TR";
  const t = T[ui];

  const [user, { trainings }, phishing] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: { departmentRef: { select: { key: true, nameTr: true, nameEn: true, isGeneral: true } } },
    }),
    getUserTrainings(session.userId),
    getPhishingSummary(session.userId),
  ]);
  const dept = user?.departmentRef && !user.departmentRef.isGeneral ? user.departmentRef : null;

  const toCard = (tr: TrainingSummary): Card => ({
    key: tr.id,
    href: `/trainings/${tr.id}`,
    title: tr.title,
    description: tr.description,
    pct: tr.pct,
    status: tr.status,
    mandatory: tr.mandatory,
    dueDate: tr.dueDate,
    meta: [t.videos(tr.videoCount), ...(tr.totalDurationSec ? [formatMinutes(tr.totalDurationSec, ui)] : [])],
    lastActivityAt: tr.lastActivityAt,
  });

  const phishingCard: Card = {
    key: "phishing",
    href: "/dashboard",
    title: t.builtIn,
    description: t.builtInDesc,
    pct: phishing.pct,
    status: phishing.trainingStatus,
    mandatory: true,
    dueDate: null,
    meta: [t.quiz],
    builtIn: true,
    lastActivityAt: null,
  };

  const generalCards = [phishingCard, ...trainings.filter((x) => x.departmentKeys.includes("general")).map(toCard)];
  const deptCards = dept
    ? trainings.filter((x) => x.departmentKeys.includes(dept.key) && !x.departmentKeys.includes("general")).map(toCard)
    : [];
  const all = [...generalCards, ...deptCards];

  const completedCount = all.filter((c) => c.status === "completed").length;
  const inProgressCount = all.filter((c) => c.status === "in_progress").length;
  const overdueCount = all.filter(
    (c) => c.dueDate && c.status !== "completed" && daysUntil(c.dueDate) < 0
  ).length;
  const overallPct = all.length ? Math.round(all.reduce((a, c) => a + c.pct, 0) / all.length) : 0;
  const allMandatoryDone = all.filter((c) => c.mandatory).every((c) => c.status === "completed");

  // "Devam et": en son etkileşim olan, tamamlanmamış eğitim
  const resume = all
    .filter((c) => c.status === "in_progress" && c.lastActivityAt)
    .sort((a, b) => b.lastActivityAt!.getTime() - a.lastActivityAt!.getTime())[0];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      {/* Özet */}
      <section className="mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-600 p-6 text-white shadow-lg shadow-blue-500/20 sm:p-8">
        <div className="flex flex-wrap items-center gap-6 sm:gap-10">
          <div className="relative">
            <ProgressRing pct={overallPct} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold">%{overallPct}</span>
              <span className="text-[11px] text-blue-100">{t.overall}</span>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-blue-100">{t.hello(session.name.split(" ")[0])}</p>
            <h1 className="text-2xl font-bold sm:text-3xl">{t.title}</h1>
            <p className="mt-1 text-blue-100">{t.ofTrainings(completedCount, all.length)}</p>
            <div className="mt-4 flex flex-wrap gap-2 text-sm">
              <span className="rounded-full bg-white/15 px-3 py-1">
                {t.inProgress}: <strong>{inProgressCount}</strong>
              </span>
              <span className="rounded-full bg-white/15 px-3 py-1">
                {t.completed}: <strong>{completedCount}</strong>
              </span>
              {overdueCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500/90 px-3 py-1">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {t.overdue}: <strong>{overdueCount}</strong>
                </span>
              )}
            </div>
          </div>
          {resume && (
            <Link
              href={resume.href}
              className="w-full rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 transition-colors hover:bg-white/20 sm:w-72"
            >
              <p className="text-xs text-blue-100">{t.continue}</p>
              <p className="mt-1 line-clamp-2 font-semibold">{resume.title}</p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/20">
                <div className="h-full rounded-full bg-white" style={{ width: `${resume.pct}%` }} />
              </div>
            </Link>
          )}
        </div>
        {allMandatoryDone && (
          <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-green-500/90 px-4 py-1.5 text-sm font-medium">
            <Sparkles className="h-4 w-4" />
            {t.allDone}
          </p>
        )}
      </section>

      {/* Genel */}
      <section className="mb-10">
        <div className="mb-4 flex items-center gap-2">
          <Globe2 className="h-5 w-5 text-amber-600" />
          <h2 className="text-lg font-semibold text-slate-900">{t.general}</h2>
          <span className="text-sm text-slate-400">· {t.generalSub}</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {generalCards.map((c) => (
            <TrainingCard key={c.key} card={c} ui={ui} />
          ))}
        </div>
      </section>

      {/* Departman */}
      <section>
        <div className="mb-4 flex items-center gap-2">
          <FolderOpen className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-slate-900">{dept ? departmentName(dept, ui) : ui === "EN" ? "Department" : "Departman"}</h2>
          <span className="text-sm text-slate-400">· {t.deptSub}</span>
        </div>
        {!dept ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-8 text-center text-sm text-slate-500">
            {t.noDept}
          </p>
        ) : deptCards.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-8 text-center text-sm text-slate-500">
            {t.noDeptTrainings}
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {deptCards.map((c) => (
              <TrainingCard key={c.key} card={c} ui={ui} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
