import { prisma } from "@/lib/prisma";
import { Users, CheckCircle2, AlertTriangle, Clock, Calendar, ShieldAlert } from "lucide-react";
import SendReminderButton from "./SendReminderButton";
import CompanyFilterSelect from "./CompanyFilterSelect";
import { daysUntilDeadline, getDeadline, deadlineFormatted } from "@/lib/config";
import { getUserStatus } from "@/lib/user-status";
import { computeRiskScore } from "@/lib/risk";
import { getFreshSession } from "@/lib/current-user";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ company?: string }>;
}) {
  const pageStart = performance.now();
  console.log("[PERF] AdminOverviewPage START");

  const sessionStart = performance.now();
  const session = await getFreshSession();
  const sessionDuration = performance.now() - sessionStart;
  console.log(`[PERF] AdminOverviewPage getFreshSession duration: ${sessionDuration.toFixed(2)}ms`);

  const t = getT(session?.language);
  const lang = session?.language === "EN" ? "EN" : "TR";

  const { company: companyFilter } = await searchParams;
  const companyId = companyFilter || null;

  const queriesStart = performance.now();
  const [users, companies] = await Promise.all([
    prisma.user.findMany({
      where: { role: "EMPLOYEE", ...(companyId ? { companyId } : {}) },
      include: {
        videoProgress: { select: { watchedPct: true, completed: true } },
        phishingAttempts: {
          orderBy: { completedAt: "desc" },
          take: 1,
          select: { passed: true, correct: true, total: true, attemptNo: true },
        },
      },
    }),
    prisma.company.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const queriesDuration = performance.now() - queriesStart;
  console.log(`[PERF] prisma.user.findMany + company.findMany duration: ${queriesDuration.toFixed(2)}ms (users: ${users.length}, companies: ${companies.length})`);

  const counts = { completed: 0, video_done: 0, failed: 0, in_progress: 0, not_started: 0 };
  for (const u of users) counts[getUserStatus(u)]++;

  const totalUsers = users.length;
  const completedUsers = counts.completed;
  const videoWatched = users.filter((u) => u.videoProgress?.completed).length;
  const inProgress = counts.in_progress + counts.video_done + counts.failed;
  const notStarted = counts.not_started;
  const incompleteCount = totalUsers - completedUsers;

  // Risk skoru: ortalama + dağılım
  const riskStart = performance.now();
  const riskDist = { low: 0, medium: 0, high: 0 };
  let riskSum = 0;
  for (const u of users) {
    const attempt = u.phishingAttempts[0];
    const r = computeRiskScore({
      status: getUserStatus(u),
      correct: attempt?.correct ?? null,
      total: attempt?.total ?? null,
      attemptCount: attempt?.attemptNo ?? 0,
    });
    riskSum += r.score;
    riskDist[r.level]++;
  }
  const riskDuration = performance.now() - riskStart;
  console.log(`[PERF] Risk score computation duration: ${riskDuration.toFixed(2)}ms`);

  const avgRisk = totalUsers > 0 ? Math.round(riskSum / totalUsers) : 0;
  const avgRiskColor =
    avgRisk < 30 ? "text-green-600" : avgRisk <= 60 ? "text-amber-600" : "text-red-600";

  const deadlineStart = performance.now();
  const [deadline, daysLeft] = await Promise.all([
    getDeadline(companyId),
    daysUntilDeadline(companyId),
  ]);
  const deadlineDuration = performance.now() - deadlineStart;
  console.log(`[PERF] getDeadline + daysUntilDeadline duration: ${deadlineDuration.toFixed(2)}ms`);

  const deadlineStr = deadlineFormatted(deadline, lang === "EN" ? "en" : "tr");
  const deadlineBg =
    daysLeft <= 7
      ? "bg-red-50 border-red-200 text-red-700"
      : daysLeft <= 14
      ? "bg-amber-50 border-amber-200 text-amber-700"
      : "bg-blue-50 border-blue-200 text-blue-700";

  const stats = [
    { label: t.adminStatTotal, value: totalUsers, icon: Users, color: "blue" },
    { label: t.adminStatCompleted, value: completedUsers, icon: CheckCircle2, color: "green" },
    { label: t.adminStatInProgress, value: inProgress, icon: Clock, color: "amber" },
    { label: t.adminStatNotStarted, value: notStarted, icon: AlertTriangle, color: "red" },
  ];

  const totalDuration = performance.now() - pageStart;
  console.log(`[PERF] AdminOverviewPage END: ${totalDuration.toFixed(2)}ms`);
  console.log(`[PERF] AdminOverviewPage breakdown: session=${sessionDuration.toFixed(2)}ms, queries=${queriesDuration.toFixed(2)}ms, risk=${riskDuration.toFixed(2)}ms, deadline=${deadlineDuration.toFixed(2)}ms, total=${totalDuration.toFixed(2)}ms`);

  return (
    <div className="p-8">
      <div className="mb-8 flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.adminOverviewTitle}</h1>
          <p className="text-slate-500 mt-1">{t.adminOverviewSub}</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {companies.length > 0 && (
            <CompanyFilterSelect
              companies={companies}
              value={companyId ?? "all"}
              allLabel={t.adminAllCompanies}
            />
          )}
          {/* Deadline */}
          <div className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm ${deadlineBg}`}>
          <Calendar className="w-4 h-4 flex-shrink-0" />
          <span>
            {t.adminDeadlinePre} <strong>{deadlineStr}</strong>
          </span>
          <span className="font-bold">{t.adminDaysLeftShort(daysLeft)}</span>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <div key={s.label} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className={`inline-flex items-center justify-center w-10 h-10 rounded-lg mb-3 bg-${s.color}-100`}>
              <s.icon className={`w-5 h-5 text-${s.color}-600`} />
            </div>
            <p className="text-3xl font-bold text-slate-900">{s.value}</p>
            <p className="text-slate-500 text-sm mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Risk skoru */}
      <div className="mb-6 grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex items-center gap-5">
          <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl bg-slate-50 border border-slate-200">
            <ShieldAlert className={`h-7 w-7 ${avgRiskColor}`} />
          </div>
          <div>
            <p className="text-slate-500 text-sm">{t.adminRiskTitle}</p>
            <p className={`text-4xl font-bold ${avgRiskColor}`}>{avgRisk}<span className="text-lg text-slate-400">/100</span></p>
            <p className="text-xs text-slate-400 mt-0.5">{t.adminRiskSub}</p>
          </div>
        </div>
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          <div className="grid grid-cols-3 gap-4 h-full items-center">
            {[
              { label: t.adminRiskLow, value: riskDist.low, color: "green" },
              { label: t.adminRiskMedium, value: riskDist.medium, color: "amber" },
              { label: t.adminRiskHigh, value: riskDist.high, color: "red" },
            ].map((r) => (
              <div key={r.label} className="text-center">
                <p className={`text-3xl font-bold text-${r.color}-600`}>{r.value}</p>
                <p className="text-slate-500 text-sm mt-1">{r.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Progress + Reminder */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        {/* Tamamlanma oranı */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          <h2 className="text-slate-900 font-medium mb-4">{t.adminCompletionRate}</h2>
          <div className="space-y-4">
            <ProgressRow label={t.adminStatCompleted} value={completedUsers} total={totalUsers} color="green" />
            <ProgressRow label={t.adminVideoWatched} value={videoWatched} total={totalUsers} color="blue" />
            <ProgressRow label={t.adminStatInProgress} value={inProgress} total={totalUsers} color="amber" />
            <ProgressRow label={t.adminStatNotStarted} value={notStarted} total={totalUsers} color="red" />
          </div>
        </div>

        {/* Hatırlatma */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div>
            <h2 className="text-slate-900 font-medium mb-1">{t.adminReminderTitle}</h2>
            <p
              className="text-slate-500 text-sm"
              dangerouslySetInnerHTML={{ __html: t.adminReminderDesc(incompleteCount) }}
            />
          </div>
          <SendReminderButton incompleteCount={incompleteCount} lang={lang} />
          <div className="mt-auto rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-500">
            {t.adminReminderNote}
          </div>
        </div>
      </div>
    </div>
  );
}

function ProgressRow({
  label,
  value,
  total,
  color,
}: {
  label: string;
  value: number;
  total: number;
  color: string;
}) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-sm mb-1.5">
        <span className="text-slate-700">{label}</span>
        <span className="text-slate-500 font-medium">
          {value} / {total}
          <span className="ml-1 text-slate-400">({pct}%)</span>
        </span>
      </div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full rounded-full bg-${color}-500 transition-all duration-500`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
