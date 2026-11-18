import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plus, PlayCircle, ShieldAlert, Clock, CalendarDays, Users } from "lucide-react";
import { requireFounder } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import { departmentName } from "@/lib/departments";
import { statsForTrainings } from "@/lib/training-admin";
import { formatMinutes } from "@/lib/trainings";

export default async function DepartmentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ key: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const session = await requireFounder();
  const ui = session.language === "EN" ? "EN" : "TR";
  const { key } = await params;
  const { lang: langParam } = await searchParams;
  const contentLang = langParam === "EN" ? "EN" : "TR";

  const department = await prisma.department.findUnique({ where: { key } });
  if (!department) notFound();

  const L =
    ui === "EN"
      ? {
          back: "All departments",
          trTab: "Turkish content",
          enTab: "English content",
          tabHint: "Shown to employees of companies whose language is",
          newTraining: "New training",
          none: "No trainings in this language yet.",
          draft: "Draft",
          published: "Published",
          mandatory: "Mandatory",
          optional: "Optional",
          videos: (n: number) => `${n} video${n === 1 ? "" : "s"}`,
          due: "Due",
          completion: (c: number, a: number) => `${c}/${a} completed`,
          builtIn: "Built-in",
          phishingTitle: "Phishing Awareness Training",
          phishingDesc: "Video + quiz + certificate. Managed from Quiz Scenarios and Reports.",
          reports: "Open reports",
          employeesTitle: "Employees in this department",
          noEmployees: "No employees assigned to this department.",
          generalEmployees: "Trainings in General are visible to all employees.",
        }
      : {
          back: "Tüm departmanlar",
          trTab: "Türkçe içerik",
          enTab: "İngilizce içerik",
          tabHint: "Dili şu olan şirketlerin çalışanlarına gösterilir:",
          newTraining: "Yeni eğitim",
          none: "Bu dilde henüz eğitim yok.",
          draft: "Taslak",
          published: "Yayında",
          mandatory: "Zorunlu",
          optional: "İsteğe bağlı",
          videos: (n: number) => `${n} video`,
          due: "Son tarih",
          completion: (c: number, a: number) => `${c}/${a} tamamladı`,
          builtIn: "Yerleşik",
          phishingTitle: "Phishing Farkındalık Eğitimi",
          phishingDesc: "Video + quiz + sertifika. Quiz Senaryoları ve Raporlar'dan yönetilir.",
          reports: "Raporları aç",
          employeesTitle: "Bu departmandaki çalışanlar",
          noEmployees: "Bu departmana atanmış çalışan yok.",
          generalEmployees: "Genel'deki eğitimler tüm çalışanlara görünür.",
        };

  const trainings = await prisma.training.findMany({
    where: { language: contentLang, departments: { some: { departmentId: department.id } } },
    orderBy: { createdAt: "desc" },
    include: {
      departments: { select: { departmentId: true, department: { select: { isGeneral: true } } } },
      videos: { select: { id: true, durationSec: true } },
    },
  });
  const stats = await statsForTrainings(
    trainings.map((t) => ({
      id: t.id,
      language: t.language,
      departmentIds: t.departments.map((d) => d.departmentId),
      includesGeneral: t.departments.some((d) => d.department.isGeneral),
      videoIds: t.videos.map((v) => v.id),
    }))
  );

  const employees = department.isGeneral
    ? []
    : await prisma.user.findMany({
        where: { departmentId: department.id, role: "USER" },
        orderBy: { name: "asc" },
        select: { id: true, name: true, email: true, company: { select: { name: true, language: true } } },
      });

  const dateFmt = (d: Date) =>
    d.toLocaleDateString(ui === "EN" ? "en-GB" : "tr-TR", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="p-8 max-w-5xl">
      <Link
        href="/admin/departments"
        className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 transition-colors hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        {L.back}
      </Link>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{departmentName(department, ui)}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {department.nameTr} · {department.nameEn}
          </p>
        </div>
        <Link
          href={`/admin/trainings/new?dept=${department.key}&lang=${contentLang}`}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          {L.newTraining}
        </Link>
      </div>

      {/* Dil sekmeleri */}
      <div className="mb-2 inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        {(["TR", "EN"] as const).map((l) => (
          <Link
            key={l}
            href={`/admin/departments/${department.key}?lang=${l}`}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
              contentLang === l ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {l === "TR" ? L.trTab : L.enTab}
          </Link>
        ))}
      </div>
      <p className="mb-6 text-xs text-slate-400">
        {L.tabHint} {contentLang === "EN" ? "English (EN)" : "Türkçe (TR)"}
      </p>

      <div className="space-y-3">
        {/* Genel: yerleşik phishing eğitimi */}
        {department.isGeneral && (
          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-slate-900">{L.phishingTitle}</p>
                <span className="rounded-full bg-amber-200/70 px-2 py-0.5 text-xs font-medium text-amber-800">
                  {L.builtIn}
                </span>
              </div>
              <p className="text-sm text-slate-600">{L.phishingDesc}</p>
            </div>
            <Link href="/admin/reports" className="text-sm font-medium text-amber-800 hover:underline">
              {L.reports}
            </Link>
          </div>
        )}

        {trainings.length === 0 && (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">
            {L.none}
          </p>
        )}

        {trainings.map((t) => {
          const s = stats.get(t.id);
          const totalSec = t.videos.reduce((a, v) => a + (v.durationSec ?? 0), 0);
          const pct = s && s.assigned > 0 ? Math.round((s.completed / s.assigned) * 100) : 0;
          return (
            <Link
              key={t.id}
              href={`/admin/trainings/${t.id}`}
              className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-blue-300"
            >
              <div className="flex flex-wrap items-start gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                  <PlayCircle className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-900">{t.title}</p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        t.published ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {t.published ? L.published : L.draft}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                      {t.mandatory ? L.mandatory : L.optional}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <PlayCircle className="h-3.5 w-3.5" />
                      {L.videos(t.videos.length)}
                    </span>
                    {totalSec > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {formatMinutes(totalSec, ui)}
                      </span>
                    )}
                    {t.dueDate && (
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {L.due}: {dateFmt(t.dueDate)}
                      </span>
                    )}
                  </div>
                </div>
                {s && t.published && (
                  <div className="w-40 text-right">
                    <p className="text-xs text-slate-500">{L.completion(s.completed, s.assigned)}</p>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-green-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>

      {/* Departman çalışanları */}
      <div className="mt-10">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Users className="h-4 w-4 text-slate-400" />
          {L.employeesTitle}
          {!department.isGeneral && <span className="text-slate-400">({employees.length})</span>}
        </h2>
        {department.isGeneral ? (
          <p className="text-sm text-slate-500">{L.generalEmployees}</p>
        ) : employees.length === 0 ? (
          <p className="text-sm text-slate-500">{L.noEmployees}</p>
        ) : (
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {employees.map((u) => (
              <Link
                key={u.id}
                href={`/admin/users/${u.id}`}
                className="flex items-center gap-3 px-5 py-3 text-sm hover:bg-slate-50"
              >
                <span className="font-medium text-slate-800">{u.name}</span>
                <span className="text-slate-400">{u.email}</span>
                <span className="ml-auto text-xs text-slate-500">
                  {u.company?.name ?? "—"} · {u.company?.language ?? "TR"}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
