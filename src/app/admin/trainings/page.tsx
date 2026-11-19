import Link from "next/link";
import { CalendarDays, Clock, PlayCircle, Plus, ShieldAlert } from "lucide-react";
import { requireFounder } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import { departmentName, listDepartments } from "@/lib/departments";
import { statsForTrainings } from "@/lib/training-admin";
import { formatMinutes, trainingText } from "@/lib/trainings";

// Admin > Eğitimler: tüm video eğitimlerin listesi; buradan eklenir ve düzenlenir.
export default async function AdminTrainingsPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string; dept?: string }>;
}) {
  const session = await requireFounder();
  const ui = session.language === "EN" ? "EN" : "TR";
  const { lang: langParam, dept: deptParam } = await searchParams;
  const langFilter = langParam === "TR" || langParam === "EN" ? langParam : null;

  const departments = await listDepartments();
  const deptFilter = departments.find((d) => d.key === deptParam) ?? null;

  const L =
    ui === "EN"
      ? {
          title: "Trainings",
          sub: "All video trainings. Add a new training or open one to edit its details and videos.",
          newTraining: "New training",
          all: "All",
          allDepts: "All departments",
          none: "No trainings match this filter.",
          draft: "Draft",
          published: "Published",
          mandatory: "Mandatory",
          optional: "Optional",
          videos: (n: number) => `${n} video${n === 1 ? "" : "s"}`,
          due: "Due",
          completion: (c: number, a: number) => `${c}/${a} completed`,
        }
      : {
          title: "Eğitimler",
          sub: "Tüm video eğitimleri. Yeni eğitim ekleyin ya da bilgilerini ve videolarını düzenlemek için bir eğitimi açın.",
          newTraining: "Yeni eğitim",
          all: "Tümü",
          allDepts: "Tüm departmanlar",
          none: "Bu filtreye uyan eğitim yok.",
          draft: "Taslak",
          published: "Yayında",
          mandatory: "Zorunlu",
          optional: "İsteğe bağlı",
          videos: (n: number) => `${n} video`,
          due: "Son tarih",
          completion: (c: number, a: number) => `${c}/${a} tamamladı`,
        };

  const trainings = await prisma.training.findMany({
    where: {
      ...(langFilter ? { language: { in: [langFilter, "BOTH"] } } : {}),
      ...(deptFilter ? { departments: { some: { departmentId: deptFilter.id } } } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      departments: { select: { departmentId: true, department: true } },
      videos: { select: { id: true, durationSec: true, language: true } },
    },
  });
  const stats = await statsForTrainings(
    trainings.map((t) => ({
      id: t.id,
      language: t.language,
      departmentIds: t.departments.map((d) => d.departmentId),
      includesGeneral: t.departments.some((d) => d.department.isGeneral),
      videos: t.videos.map((v) => ({ id: v.id, language: v.language })),
    }))
  );

  const href = (lang: string | null, dept: string | null) => {
    const q = new URLSearchParams();
    if (lang) q.set("lang", lang);
    if (dept) q.set("dept", dept);
    const s = q.toString();
    return `/admin/trainings${s ? `?${s}` : ""}`;
  };
  const dateFmt = (d: Date) =>
    d.toLocaleDateString(ui === "EN" ? "en-GB" : "tr-TR", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{L.title}</h1>
          <p className="mt-1 max-w-2xl text-slate-500">{L.sub}</p>
        </div>
        <Link
          href={`/admin/trainings/new${deptFilter || langFilter ? `?${new URLSearchParams({ ...(deptFilter ? { dept: deptFilter.key } : {}), ...(langFilter ? { lang: langFilter } : {}) })}` : ""}`}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          {L.newTraining}
        </Link>
      </div>

      {/* Filtreler */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {([null, "TR", "EN"] as const).map((l) => (
            <Link
              key={l ?? "all"}
              href={href(l, deptFilter?.key ?? null)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                langFilter === l ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {l ?? L.all}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Link
            href={href(langFilter, null)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              !deptFilter ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {L.allDepts}
          </Link>
          {departments.map((d) => (
            <Link
              key={d.key}
              href={href(langFilter, d.key)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                deptFilter?.key === d.key
                  ? "border-blue-600 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {departmentName(d, ui)}
            </Link>
          ))}
        </div>
      </div>

      {/* Yerleşik: Phishing Awareness (video + quiz + sertifika) — Genel, her iki dil */}
      {(!deptFilter || deptFilter.isGeneral) && (
        <Link
          href="/admin/trainings/phishing-awareness"
          className="mb-3 flex flex-wrap items-center gap-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-5 shadow-sm transition-colors hover:border-amber-300"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold text-slate-900">{ui === "EN" ? "Phishing Awareness Training" : "Phishing Farkındalık Eğitimi"}</p>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-white">TR · EN</span>
              <span className="rounded-full bg-amber-200/70 px-2 py-0.5 text-xs font-medium text-amber-800">
                {ui === "EN" ? "Built-in" : "Yerleşik"}
              </span>
              <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">{L.published}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {ui === "EN"
                ? "Video + quiz + certificate · General · edit the videos, due date, passing score and quiz"
                : "Video + quiz + sertifika · Genel · videoları, son tarihi, geçme notunu ve quiz'i düzenleyin"}
            </p>
          </div>
        </Link>
      )}

      {trainings.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">
          {L.none}
        </p>
      ) : (
        <div className="space-y-3">
          {trainings.map((t) => {
            const s = stats.get(t.id);
            // İki dilli eğitimde süre: dillerden birinin (en uzun) toplamı; video sayısı dil bazında
            const byLang = (l: string) => t.videos.filter((v) => v.language === l);
            const totalSec = Math.max(
              ...["TR", "EN"].map((l) => byLang(l).reduce((a, v) => a + (v.durationSec ?? 0), 0))
            );
            const videoLabel =
              t.language === "BOTH"
                ? `TR ${byLang("TR").length} · EN ${byLang("EN").length} video`
                : L.videos(t.videos.length);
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
                      <p className="font-semibold text-slate-900">{trainingText(t, ui).title}</p>
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-white">
                        {t.language === "BOTH" ? "TR · EN" : t.language}
                      </span>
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
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {t.departments.map((d) => (
                        <span key={d.departmentId} className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[11px] text-blue-700">
                          {departmentName(d.department, ui)}
                        </span>
                      ))}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <PlayCircle className="h-3.5 w-3.5" />
                        {videoLabel}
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
      )}
    </div>
  );
}
