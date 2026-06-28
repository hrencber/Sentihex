"use client";

import { useState, useMemo } from "react";
import { Search, ChevronLeft, ChevronRight, Building2, Briefcase } from "lucide-react";
import { getStatusLabels, STATUS_STYLES, type StatusKey } from "@/lib/user-status";

type Row = {
  id: string;
  name: string;
  email: string;
  department: string | null;
  company: string | null;
  language: string;
  videoPct: number;
  correct: number | null;
  total: number | null;
  passed: boolean | null;
  attemptNo: number | null;
  status: StatusKey;
};

const PAGE_SIZE = 25;

const FILTER_KEYS: (StatusKey | "all")[] = ["all", "completed", "failed", "video_done", "in_progress", "not_started"];

const LABELS = {
  TR: {
    all: "Tümü",
    allDepts: "Tüm Departmanlar",
    allCompanies: "Tüm Şirketler",
    search: "İsim, e-posta veya departman ara…",
    headers: ["Ad Soyad", "E-posta", "Şirket", "Departman", "Dil", "Video %", "Quiz Sonucu", "Deneme", "Durum"],
    noResult: "Sonuç bulunamadı.",
    records: (n: number) => `${n} kayıt`,
    range: (a: number, b: number) => `${a}–${b} arası`,
    langTR: "Türkçe",
    langEN: "İngilizce",
    videoPct: (p: number) => `%${p}`,
  },
  EN: {
    all: "All",
    allDepts: "All Departments",
    allCompanies: "All Companies",
    search: "Search name, email or department…",
    headers: ["Name", "Email", "Company", "Department", "Language", "Video %", "Quiz Result", "Attempt", "Status"],
    noResult: "No results found.",
    records: (n: number) => `${n} records`,
    range: (a: number, b: number) => `${a}–${b}`,
    langTR: "Turkish",
    langEN: "English",
    videoPct: (p: number) => `${p}%`,
  },
} as const;

export default function ReportsTable({ rows, lang = "TR" }: { rows: Row[]; lang?: "TR" | "EN" }) {
  const L = LABELS[lang];
  const statusLabels = getStatusLabels(lang);

  const filterLabels: Record<StatusKey | "all", string> = {
    all: L.all,
    completed: statusLabels.completed,
    failed: statusLabels.failed,
    video_done: statusLabels.video_done,
    in_progress: statusLabels.in_progress,
    not_started: statusLabels.not_started,
  };

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusKey | "all">("all");
  const [dept, setDept] = useState<string>("all");
  const [company, setCompany] = useState<string>("all");
  const [page, setPage] = useState(1);

  const departments = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => { if (r.department) set.add(r.department); });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr-TR"));
  }, [rows]);

  const companies = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => { if (r.company) set.add(r.company); });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr-TR"));
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr-TR");
    return rows.filter((r) => {
      if (filter !== "all" && r.status !== filter) return false;
      if (dept !== "all" && r.department !== dept) return false;
      if (company !== "all" && r.company !== company) return false;
      if (!q) return true;
      return (
        r.name.toLocaleLowerCase("tr-TR").includes(q) ||
        r.email.toLocaleLowerCase("tr-TR").includes(q) ||
        (r.department ?? "").toLocaleLowerCase("tr-TR").includes(q)
      );
    });
  }, [rows, search, filter, dept, company]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function resetPage<T>(setter: (v: T) => void) {
    return (v: T) => { setter(v); setPage(1); };
  }

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-4 flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => resetPage(setSearch)(e.target.value)}
              placeholder={L.search}
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          {companies.length > 0 && (
            <div className="relative">
              <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={company}
                onChange={(e) => resetPage(setCompany)(e.target.value)}
                className="appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="all">{L.allCompanies}</option>
                {companies.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          )}
          {departments.length > 0 && (
            <div className="relative">
              <Briefcase className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={dept}
                onChange={(e) => resetPage(setDept)(e.target.value)}
                className="appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="all">{L.allDepts}</option>
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FILTER_KEYS.map((key) => (
            <button
              key={key}
              onClick={() => resetPage(setFilter)(key)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === key ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {filterLabels[key]}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[860px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              {L.headers.map((h) => (
                <th key={h} className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-5 py-3 text-sm text-slate-900">{r.name}</td>
                <td className="px-5 py-3 text-sm text-slate-500">{r.email}</td>
                <td className="px-5 py-3 text-sm text-slate-500">{r.company ?? "—"}</td>
                <td className="px-5 py-3 text-sm text-slate-500">{r.department ?? "—"}</td>
                <td className="px-5 py-3 text-sm text-slate-500">
                  {r.language === "EN" ? L.langEN : L.langTR}
                </td>
                <td className="px-5 py-3 text-sm text-slate-600">{L.videoPct(r.videoPct)}</td>
                <td className="px-5 py-3 text-sm">
                  {r.correct !== null ? (
                    <span className={r.passed ? "text-green-600" : "text-red-600"}>
                      {r.correct}/{r.total}
                    </span>
                  ) : "—"}
                </td>
                <td className="px-5 py-3 text-sm text-slate-500">{r.attemptNo ?? "—"}</td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs ${STATUS_STYLES[r.status]}`}>
                    {statusLabels[r.status]}
                  </span>
                </td>
              </tr>
            ))}
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={9} className="py-12 text-center text-sm text-slate-500">
                  {L.noResult}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
        <span>
          {L.records(filtered.length)}
          {filtered.length > 0 && (
            <> • {L.range((safePage - 1) * PAGE_SIZE + 1, Math.min(safePage * PAGE_SIZE, filtered.length))}</>
          )}
        </span>
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 transition-colors hover:bg-slate-100 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-1">{safePage} / {totalPages}</span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 transition-colors hover:bg-slate-100 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
