"use client";

import { useState, useMemo, useTransition, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Building2,
  Trash2,
  RotateCcw,
  X,
  Eye,
} from "lucide-react";
import { getStatusLabels, STATUS_STYLES, type StatusKey } from "@/lib/user-status";
import { RISK_STYLES, riskLabel, type RiskLevel } from "@/lib/risk";
import { toast } from "sonner";
import { bulkDeleteUsers, bulkResetProgress, bulkReassignCompany } from "./actions";
import EditUserDialog from "@/components/EditUserDialog";
import DeleteUserButton from "./DeleteUserButton";
import SendResetDialog from "./SendResetDialog";
import ConfirmationDialog from "@/components/ui/confirmation-dialog";

type Row = {
  id: string;
  name: string;
  email: string;
  department: string | null;
  company: string | null;
  language: string;
  videoCompleted: boolean;
  videoPct: number;
  correct: number | null;
  total: number | null;
  passed: boolean | null;
  status: StatusKey;
  riskScore: number;
  riskLevel: RiskLevel;
  role: string;
  isActive: boolean;
  position: string | null;
  companyId: string | null;
};

type CompanyOption = { id: string; name: string };

const PAGE_SIZE = 25;

const FILTER_KEYS: (StatusKey | "all")[] = ["all", "completed", "failed", "video_done", "in_progress", "not_started"];

const LABELS = {
  TR: {
    all: "Tümü",
    allCompanies: "Tüm Şirketler",
    search: "İsim, e-posta veya departman ara…",
    headers: ["Ad Soyad", "E-posta", "Şirket", "Departman", "Dil", "Video", "Quiz", "Durum", "Risk", ""],
    noResult: "Sonuç bulunamadı.",
    records: (n: number) => `${n} kayıt`,
    range: (a: number, b: number) => `${a}–${b} arası`,
    langTR: "Türkçe",
    langEN: "İngilizce",
    videoPct: (p: number) => `%${p}`,
    selected: (n: number) => `${n} seçili`,
    bulkDelete: "Sil",
    bulkReset: "İlerlemeyi Sıfırla",
    bulkMove: "Taşı",
    moveTo: "Şirkete taşı…",
    clear: "Temizle",
    confirmDelete: (n: number) => `${n} kullanıcı silinecek. Emin misiniz?`,
    confirmReset: (n: number) => `${n} kullanıcının video ve quiz ilerlemesi sıfırlanacak. Emin misiniz?`,
    deleteTitle: "Kullanıcıları Sil",
    resetTitle: "İlerlemeyi Sıfırla",
    cancel: "İptal",
    edit: "Düzenle",
    resetPw: "Şifre Sıfırla",
    viewDetails: "Detay",
    deleted: "Kullanıcılar silindi.",
    resetDone: "İlerleme sıfırlandı.",
    moved: "Kullanıcılar taşındı.",
  },
  EN: {
    all: "All",
    allCompanies: "All Companies",
    search: "Search name, email or department…",
    headers: ["Name", "Email", "Company", "Department", "Language", "Video", "Quiz", "Status", "Risk", ""],
    noResult: "No results found.",
    records: (n: number) => `${n} records`,
    range: (a: number, b: number) => `${a}–${b}`,
    langTR: "Turkish",
    langEN: "English",
    videoPct: (p: number) => `${p}%`,
    selected: (n: number) => `${n} selected`,
    bulkDelete: "Delete",
    bulkReset: "Reset Progress",
    bulkMove: "Move",
    moveTo: "Move to company…",
    clear: "Clear",
    confirmDelete: (n: number) => `${n} users will be deleted. Are you sure?`,
    confirmReset: (n: number) => `Video and quiz progress of ${n} users will be reset. Are you sure?`,
    deleteTitle: "Delete Users",
    resetTitle: "Reset Progress",
    cancel: "Cancel",
    edit: "Edit",
    resetPw: "Reset Password",
    viewDetails: "Details",
    deleted: "Users deleted.",
    resetDone: "Progress reset.",
    moved: "Users moved.",
  },
} as const;

export default function UsersTable({
  rows,
  lang = "TR",
  companies = [],
  isFounder = false,
}: {
  rows: Row[];
  lang?: "TR" | "EN";
  companies?: CompanyOption[];
  isFounder?: boolean;
}) {
  const L = LABELS[lang];
  const router = useRouter();
  const statusLabels = getStatusLabels(lang);
  const [pending, startTransition] = useTransition();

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
  const [company, setCompany] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [moveTarget, setMoveTarget] = useState("");

  const companyNames = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => { if (r.company) set.add(r.company); });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr-TR"));
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr-TR");
    return rows.filter((r) => {
      if (filter !== "all" && r.status !== filter) return false;
      if (company !== "all" && r.company !== company) return false;
      if (!q) return true;
      return (
        r.name.toLocaleLowerCase("tr-TR").includes(q) ||
        r.email.toLocaleLowerCase("tr-TR").includes(q) ||
        (r.department ?? "").toLocaleLowerCase("tr-TR").includes(q)
      );
    });
  }, [rows, search, filter, company]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const allFilteredSelected = filtered.length > 0 && filtered.every((r) => selected.has(r.id));

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllFiltered() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) filtered.forEach((r) => next.delete(r.id));
      else filtered.forEach((r) => next.add(r.id));
      return next;
    });
  }

  function clearSelection() {
    setSelected(new Set());
    setMoveTarget("");
  }

  const ids = useCallback(() => [...selected], [selected]);

  const [confirmType, setConfirmType] = useState<"delete" | "reset" | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);

  const handleBulkConfirm = useCallback(async () => {
    setBulkLoading(true);
    if (confirmType === "delete") {
      const res = await bulkDeleteUsers(ids());
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success(L.deleted);
        clearSelection();
        router.refresh();
      }
    } else if (confirmType === "reset") {
      const res = await bulkResetProgress(ids());
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success(L.resetDone);
        clearSelection();
        router.refresh();
      }
    }
    setBulkLoading(false);
    setConfirmType(null);
  }, [confirmType, ids, L, router]);

  function handleMove() {
    if (!moveTarget) return;
    startTransition(async () => {
      const res = await bulkReassignCompany(ids(), moveTarget);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success(L.moved);
        clearSelection();
        router.refresh();
      }
    });
  }

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder={L.search}
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          {companyNames.length > 0 && (
            <div className="relative">
              <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={company}
                onChange={(e) => { setCompany(e.target.value); setPage(1); }}
                className="appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="all">{L.allCompanies}</option>
                {companyNames.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FILTER_KEYS.map((key) => (
            <button
              key={key}
              onClick={() => { setFilter(key); setPage(1); }}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === key ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {filterLabels[key]}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5">
          <span className="text-sm font-medium text-blue-800">{L.selected(selected.size)}</span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setConfirmType("delete")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {L.bulkDelete}
            </button>
            <button
              onClick={() => setConfirmType("reset")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-amber-600 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {L.bulkReset}
            </button>
            {companies.length > 0 && (
              <div className="flex items-center gap-1.5">
                <select
                  value={moveTarget}
                  onChange={(e) => setMoveTarget(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white py-1.5 pl-2 pr-7 text-xs text-slate-700"
                >
                  <option value="">{L.moveTo}</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <button
                  onClick={handleMove}
                  disabled={pending || !moveTarget}
                  aria-busy={pending}
                  aria-disabled={pending || !moveTarget}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
                >
                  <Building2 className="h-3.5 w-3.5" />
                  {L.bulkMove}
                </button>
              </div>
            )}
          </div>
          <button
            onClick={clearSelection}
            className="ml-auto inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800"
          >
            <X className="h-3.5 w-3.5" />
            {L.clear}
          </button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[1020px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="px-4 py-3 w-10">
                <input
                  type="checkbox"
                  checked={allFilteredSelected}
                  onChange={toggleAllFiltered}
                  className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-blue-600"
                />
              </th>
              {L.headers.map((h, i) => (
                <th key={i} className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.map((r) => (
              <tr
                key={r.id}
                className={`transition-colors ${selected.has(r.id) ? "bg-blue-50/60" : "hover:bg-slate-50"}`}
              >
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selected.has(r.id)}
                    onChange={() => toggleOne(r.id)}
                    className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-blue-600"
                  />
                </td>
                <td className="px-5 py-3 text-sm font-medium text-slate-900">
                  <Link href={`/admin/users/${r.id}`} className="hover:text-blue-600 hover:underline">
                    {r.name}
                  </Link>
                </td>
                <td className="px-5 py-3 text-sm text-slate-500">{r.email}</td>
                <td className="px-5 py-3 text-sm text-slate-500">{r.company ?? "—"}</td>
                <td className="px-5 py-3 text-sm text-slate-500">{r.department ?? "—"}</td>
                <td className="px-5 py-3 text-sm text-slate-500">
                  {r.language === "EN" ? L.langEN : L.langTR}
                </td>
                <td className="px-5 py-3">
                  {r.videoCompleted ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                  ) : (
                    <span className="text-sm text-slate-500">{L.videoPct(r.videoPct)}</span>
                  )}
                </td>
                <td className="px-5 py-3">
                  {r.correct !== null ? (
                    <span className={`text-sm font-medium ${r.passed ? "text-green-600" : "text-red-600"}`}>
                      {r.correct}/{r.total}
                    </span>
                  ) : (
                    <span className="text-sm text-slate-500">—</span>
                  )}
                </td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs ${STATUS_STYLES[r.status]}`}>
                    {statusLabels[r.status]}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${RISK_STYLES[r.riskLevel]}`}
                    title={riskLabel(r.riskLevel, lang)}
                  >
                    <span className="font-semibold">{r.riskScore}</span>
                    <span className="opacity-70">{riskLabel(r.riskLevel, lang)}</span>
                  </span>
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-1">
                    {(isFounder || r.role === "USER") && (
                      <EditUserDialog
                        user={{
                          id: r.id,
                          name: r.name,
                          email: r.email,
                          role: r.role,
                          department: r.department,
                          position: r.position,
                          language: r.language,
                          companyId: r.companyId,
                          isActive: r.isActive,
                        }}
                        lang={lang}
                        companies={companies}
                        isFounder={isFounder}
                        compact
                      />
                    )}
                    {(isFounder || r.role === "USER") && (
                      <SendResetDialog userId={r.id} lang={lang} userName={r.name} compact />
                    )}
                    <Link
                      href={`/admin/users/${r.id}`}
                      className="inline-flex items-center justify-center rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-blue-600"
                      aria-label={L.viewDetails}
                      title={L.viewDetails}
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Link>
                    <DeleteUserButton userId={r.id} userName={r.name} lang={lang} />
                  </div>
                </td>
              </tr>
            ))}
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={11} className="py-12 text-center text-sm text-slate-500">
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

      <ConfirmationDialog
        open={confirmType !== null}
        onOpenChange={(open) => { if (!open) setConfirmType(null); }}
        title={confirmType === "delete" ? L.deleteTitle : L.resetTitle}
        description={confirmType === "delete" ? L.confirmDelete(selected.size) : L.confirmReset(selected.size)}
        confirmLabel={confirmType === "delete" ? L.bulkDelete : L.bulkReset}
        cancelLabel={L.cancel}
        destructive={confirmType === "delete"}
        onConfirm={handleBulkConfirm}
        loading={bulkLoading}
      />
    </div>
  );
}
