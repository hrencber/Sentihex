"use client";

import { useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Upload, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { MEMBER_DEPARTMENTS } from "@/lib/department-list";

const LABELS = {
  TR: {
    trigger: "Excel'den İçe Aktar",
    title: "Excel'den Kullanıcı Aktar",
    company: "Şirket",
    companyPlaceholder: "Şirket seçin…",
    formatTitle: "Excel formatı:",
    formatCols: "Sütunlar:",
    formatNote: "Başlık satırı dahil edilmeli. Mevcut e-posta adresleri atlanır. Tüm kullanıcılar seçilen şirkete eklenir.",
    selectCompanyFirst: "Lütfen önce bir şirket seçin.",
    imported: (n: number, s: number) => `${n} kullanıcı eklendi, ${s} atlandı`,
    submit: "İçe Aktar",
    loading: "Aktarılıyor…",
  },
  EN: {
    trigger: "Import from Excel",
    title: "Import Users from Excel",
    company: "Company",
    companyPlaceholder: "Select a company…",
    formatTitle: "Excel format:",
    formatCols: "Columns:",
    formatNote: "Header row must be included. Existing email addresses are skipped. All users are added to the selected company.",
    selectCompanyFirst: "Please select a company first.",
    imported: (n: number, s: number) => `${n} users added, ${s} skipped`,
    submit: "Import",
    loading: "Importing…",
  },
} as const;

type CompanyOption = { id: string; name: string };

export default function ExcelImportDialog({
  lang = "TR",
  companies,
}: {
  lang?: "TR" | "EN";
  companies: CompanyOption[];
}) {
  const L = LABELS[lang];
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [companyId, setCompanyId] = useState("");
  const [result, setResult] = useState<{ imported: number; skipped: number; errors: string[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleImport() {
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    if (!companyId) {
      setResult({ imported: 0, skipped: 0, errors: [L.selectCompanyFirst] });
      return;
    }
    setLoading(true);
    setResult(null);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("companyId", companyId);
    const res = await fetch("/api/admin/import-users", { method: "POST", body: formData });
    const data = await res.json();
    setResult(data);
    setLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-100 text-sm font-medium transition-colors">
        <Upload className="w-4 h-4" />
        {L.trigger}
      </DialogTrigger>
      <DialogContent className="bg-white border-slate-200 text-slate-900">
        <DialogHeader>
          <DialogTitle>{L.title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">{L.company}</label>
            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className="w-full h-9 rounded-md bg-white border border-slate-300 text-slate-900 text-sm px-3"
            >
              <option value="" disabled>{L.companyPlaceholder}</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-sm text-slate-500">
            <p className="font-medium text-slate-700 mb-2">{L.formatTitle}</p>
            <p>{L.formatCols} <span className="text-blue-600">name | email | department | password | language</span></p>
            <p className="text-xs text-slate-500">
              {lang === "EN" ? "department (required): " : "department (zorunlu): "}
              {MEMBER_DEPARTMENTS.map((d) => (lang === "EN" ? d.nameEn : d.nameTr)).join(", ")}
            </p>
            <p className="mt-1 text-xs">{L.formatNote}</p>
          </div>

          <div>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls"
              className="block w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer"
            />
          </div>

          {result && (
            <div className={`rounded-lg p-4 text-sm ${result.errors.length > 0 ? "bg-amber-50 border border-amber-200" : "bg-green-50 border border-green-200"}`}>
              <p className="text-green-700 flex items-center gap-2 mb-1">
                <CheckCircle2 className="w-4 h-4" />
                {L.imported(result.imported, result.skipped)}
              </p>
              {result.errors.map((e, i) => (
                <p key={i} className="text-amber-700 text-xs flex items-start gap-2 mt-1">
                  <AlertCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                  {e}
                </p>
              ))}
            </div>
          )}

          <Button onClick={handleImport} disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700">
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Upload className="w-4 h-4 mr-2" />}
            {loading ? L.loading : L.submit}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
