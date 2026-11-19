import Link from "next/link";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  ListChecks,
  ShieldAlert,
  Users,
  PlayCircle,
} from "lucide-react";
import SendReminderButton from "./SendReminderButton";
import CompanyFilterSelect from "./CompanyFilterSelect";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/authorization";
import { getT } from "@/lib/i18n";
import { getTrainingOverview } from "@/lib/overview-stats";

// Admin Genel Bakış — eğitim portalının durumu (tüm eğitimler, departmanlar).
// Phishing testi / risk skoru verileri Simülasyonlar > Genel bakış'ta.
export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ company?: string }>;
}) {
  const [session, { company: companyFilter }] = await Promise.all([requireAdmin(), searchParams]);
  const t = getT(session.language);
  const ui = session.language === "EN" ? "EN" : "TR";
  const companyId = companyFilter || null;
  const isFounder = session.role === "FOUNDER";

  const [companies, o] = await Promise.all([
    prisma.company.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    getTrainingOverview(companyId),
  ]);

  const L =
    ui === "EN"
      ? {
          sub: "Status of all trainings across the portal",
          employees: "Employees",
          trainings: "Active trainings",
          completion: "Overall completion",
          completionSub: (c: number, a: number) => `${c} of ${a} assignments completed`,
          overdue: "Overdue assignments",
          allDone: (n: number) => `${n} employees completed all their trainings`,
          byTraining: "Trainings",
          byTrainingSub: "Completion per training (assigned employees)",
          builtIn: "Built-in",
          due: "Due",
          completed: "completed",
          inProgress: "in progress",
          overdueL: "overdue",
          noAssigned: "No employees assigned",
          byDept: "Departments",
          byDeptSub: "Completion of assigned trainings per department",
          people: "employees",
          noDept: (n: number) => `${n} employees have no department — assign one under Users.`,
          reminderTitle: "Phishing Awareness reminder",
          manage: "Manage trainings →",
        }
      : {
          sub: "Portaldaki tüm eğitimlerin durumu",
          employees: "Çalışan",
          trainings: "Aktif eğitim",
          completion: "Genel tamamlama",
          completionSub: (c: number, a: number) => `${a} atamanın ${c} tanesi tamamlandı`,
          overdue: "Süresi geçen atama",
          allDone: (n: number) => `${n} çalışan tüm eğitimlerini tamamladı`,
          byTraining: "Eğitimler",
          byTrainingSub: "Eğitim bazında tamamlama (atanan çalışanlar)",
          builtIn: "Yerleşik",
          due: "Son tarih",
          completed: "tamamladı",
          inProgress: "devam ediyor",
          overdueL: "süresi geçti",
          noAssigned: "Atanan çalışan yok",
          byDept: "Departmanlar",
          byDeptSub: "Departman bazında atanan eğitimlerin tamamlanması",
          people: "çalışan",
          noDept: (n: number) => `${n} çalışanın departmanı yok — Kullanıcılar'dan atayın.`,
          reminderTitle: "Phishing Awareness hatırlatması",
          manage: "Eğitimleri yönet →",
        };

  const pct = (v: number, of: number) => (of > 0 ? Math.round((v / of) * 100) : 0);
  const barColor = (p: number) => (p >= 70 ? "bg-green-500" : p >= 40 ? "bg-amber-500" : "bg-red-500");
  const dateFmt = (d: Date) =>
    d.toLocaleDateString(ui === "EN" ? "en-GB" : "tr-TR", { day: "numeric", month: "short", year: "numeric" });

  const cards = [
    { label: L.employees, value: String(o.employeeCount), sub: null, icon: Users, cls: "bg-blue-100 text-blue-600" },
    { label: L.trainings, value: String(o.publishedTrainings), sub: null, icon: GraduationCap, cls: "bg-violet-100 text-violet-600" },
    {
      label: L.completion,
      value: `%${o.completionPct}`,
      sub: L.completionSub(o.completedAssignments, o.assignments),
      icon: CheckCircle2,
      cls: "bg-green-100 text-green-600",
    },
    {
      label: L.overdue,
      value: String(o.overdueAssignments),
      sub: null,
      icon: AlertTriangle,
      cls: o.overdueAssignments > 0 ? "bg-red-100 text-red-600" : "bg-slate-100 text-slate-500",
    },
  ];

  return (
    <div className="p-8">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.adminOverviewTitle}</h1>
          <p className="mt-1 text-slate-500">{L.sub}</p>
        </div>
        {companies.length > 0 && (
          <CompanyFilterSelect companies={companies} value={companyId ?? "all"} allLabel={t.adminAllCompanies} />
        )}
      </div>

      <div className="mb-4 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg ${c.cls}`}>
              <c.icon className="h-5 w-5" />
            </div>
            <p className="text-3xl font-bold text-slate-900">{c.value}</p>
            <p className="mt-1 text-sm text-slate-500">{c.label}</p>
            {c.sub && <p className="mt-0.5 text-xs text-slate-400">{c.sub}</p>}
          </div>
        ))}
      </div>
      {o.employeeCount > 0 && (
        <p className="mb-8 inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-1 text-sm text-green-700">
          <ListChecks className="h-4 w-4" />
          {L.allDone(o.fullyDone)}
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Eğitim bazında */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-medium text-slate-900">{L.byTraining}</h2>
              <p className="text-xs text-slate-400">{L.byTrainingSub}</p>
            </div>
            {isFounder && (
              <Link href="/admin/trainings" className="text-sm font-medium text-blue-600 hover:underline">
                {L.manage}
              </Link>
            )}
          </div>
          <div className="space-y-5">
            {o.rows.map((r) => {
              const p = pct(r.completed, r.assigned);
              const href = r.builtIn ? "/admin/trainings/phishing-awareness" : `/admin/trainings/${r.id}`;
              const title = (
                <span className="inline-flex flex-wrap items-center gap-2">
                  {r.builtIn ? (
                    <ShieldAlert className="h-4 w-4 text-amber-600" />
                  ) : (
                    <PlayCircle className="h-4 w-4 text-blue-600" />
                  )}
                  <span className="font-medium text-slate-800">{r.title}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">{r.language}</span>
                  {r.builtIn && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">{L.builtIn}</span>
                  )}
                </span>
              );
              return (
                <div key={r.id}>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                    {isFounder ? (
                      <Link href={href} className="hover:underline">
                        {title}
                      </Link>
                    ) : (
                      title
                    )}
                    <span className="text-slate-500">
                      {r.assigned > 0 ? (
                        <>
                          <strong className="text-slate-700">{r.completed}</strong> / {r.assigned} {L.completed}
                          <span className="ml-1 text-slate-400">(%{p})</span>
                        </>
                      ) : (
                        L.noAssigned
                      )}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${barColor(p)}`} style={{ width: `${p}%` }} />
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-4 text-xs text-slate-400">
                    {r.inProgress > 0 && (
                      <span>
                        {r.inProgress} {L.inProgress}
                      </span>
                    )}
                    {r.overdue > 0 && (
                      <span className="text-red-600">
                        {r.overdue} {L.overdueL}
                      </span>
                    )}
                    {r.dueDate && (
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3 w-3" />
                        {L.due}: {dateFmt(r.dueDate)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-6">
          {/* Departman bazında */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-medium text-slate-900">{L.byDept}</h2>
            <p className="mb-4 text-xs text-slate-400">{L.byDeptSub}</p>
            <div className="space-y-3">
              {o.deptRows
                .filter((d) => d.employees > 0)
                .map((d) => {
                  const p = pct(d.completed, d.assignments);
                  return (
                    <div key={d.key}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span className="text-slate-700">{ui === "EN" ? d.nameEn : d.nameTr}</span>
                        <span className="text-xs text-slate-500">
                          {d.employees} {L.people} · %{p}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div className={`h-full rounded-full ${barColor(p)}`} style={{ width: `${p}%` }} />
                      </div>
                    </div>
                  );
                })}
            </div>
            {o.noDept > 0 && <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{L.noDept(o.noDept)}</p>}
          </div>

          {/* Phishing hatırlatması */}
          <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div>
              <h2 className="mb-1 font-medium text-slate-900">{L.reminderTitle}</h2>
              <p className="text-sm text-slate-500" dangerouslySetInnerHTML={{ __html: t.adminReminderDesc(o.incompletePhishing) }} />
            </div>
            <SendReminderButton incompleteCount={o.incompletePhishing} lang={ui} companyId={companyId} />
          </div>
        </div>
      </div>
    </div>
  );
}
