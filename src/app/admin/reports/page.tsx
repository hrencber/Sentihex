import { prisma } from "@/lib/prisma";
import { localizeDepartment } from "@/lib/department-list";
import { Clock, Timer } from "lucide-react";
import ExportButton from "./ExportButton";
import PdfReportButton from "./PdfReportButton";
import ReportsTable from "./ReportsTable";
import { getUserStatus } from "@/lib/user-status";
import { formatDuration, median } from "@/lib/duration";
import { requireAdmin } from "@/lib/auth/authorization";
import { getT } from "@/lib/i18n";

export default async function ReportsPage() {
  const session = await requireAdmin();
  const t = getT(session.language);
  const lang = session.language === "EN" ? "EN" : "TR";

  const users = await prisma.user.findMany({
    where: { role: "USER" },
    include: {
      company: { select: { name: true } },
      videoProgress: true,
      phishingAttempts: { orderBy: [{ passed: "desc" }, { completedAt: "desc" }], take: 1 },
    },
    orderBy: { name: "asc" },
  });

  const counts = { completed: 0, video_done: 0, failed: 0, in_progress: 0, not_started: 0 };
  for (const u of users) counts[getUserStatus(u)]++;

  // Tamamlanma süreleri: ilk video etkileşiminden (startedAt) geçilen quize kadar
  const durations: number[] = [];
  for (const u of users) {
    const attempt = u.phishingAttempts[0];
    const startedAt = u.videoProgress?.startedAt;
    if (attempt?.passed && startedAt) {
      const ms = new Date(attempt.completedAt).getTime() - new Date(startedAt).getTime();
      if (ms > 0) durations.push(ms);
    }
  }
  const avgMs = durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
  const medianMs = median(durations);

  const rows = users.map((u) => {
    const attempt = u.phishingAttempts[0];
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      department: localizeDepartment(u.department, lang),
      company: u.company?.name ?? null,
      language: u.language,
      videoPct: Math.round(u.videoProgress?.watchedPct ?? 0),
      correct: attempt?.correct ?? null,
      total: attempt?.total ?? null,
      passed: attempt?.passed ?? null,
      attemptNo: attempt?.attemptNo ?? null,
      status: getUserStatus(u),
    };
  });

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.adminReportsTitle}</h1>
          <p className="text-slate-500 mt-1">{t.adminReportsSub}</p>
        </div>
        <div className="flex gap-3">
          <PdfReportButton lang={lang} />
          <ExportButton lang={lang} />
        </div>
      </div>

      {/* Completion time metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-center gap-4">
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-blue-50">
            <Clock className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <p className="text-slate-500 text-sm">{t.adminAvgCompletionTime}</p>
            {durations.length > 0 ? (
              <>
                <p className="text-2xl font-bold text-slate-900">{formatDuration(avgMs, lang)}</p>
                <p className="text-xs text-slate-400">{t.adminCompletionTimeNote(durations.length)}</p>
              </>
            ) : (
              <p className="text-sm text-slate-400 mt-1">{t.adminCompletionTimeNoData}</p>
            )}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-center gap-4">
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-violet-50">
            <Timer className="h-6 w-6 text-violet-600" />
          </div>
          <div>
            <p className="text-slate-500 text-sm">{t.adminMedianCompletionTime}</p>
            {durations.length > 0 ? (
              <p className="text-2xl font-bold text-slate-900">{formatDuration(medianMs, lang)}</p>
            ) : (
              <p className="text-sm text-slate-400 mt-1">{t.adminCompletionTimeNoData}</p>
            )}
          </div>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
        {[
          { label: t.adminReportCompleted, count: counts.completed, color: "green" },
          { label: t.adminReportVideoDone, count: counts.video_done, color: "blue" },
          { label: t.adminReportFailed, count: counts.failed, color: "red" },
          { label: t.adminReportInProgress, count: counts.in_progress, color: "amber" },
          { label: t.adminReportNotStarted, count: counts.not_started, color: "slate" },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-slate-200 rounded-xl p-4 text-center shadow-sm">
            <p className={`text-2xl font-bold text-${s.color}-600`}>{s.count}</p>
            <p className="text-slate-500 text-sm mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Table (arama + filtre + sayfalama) */}
      <ReportsTable rows={rows} lang={lang} />
    </div>
  );
}
