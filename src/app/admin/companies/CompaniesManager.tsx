"use client";

import { useState, useActionState, useTransition, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building2, Plus, Loader2, Pencil, Trash2, Users, Mail } from "lucide-react";
import { toast } from "sonner";
import { getT } from "@/lib/i18n";
import ConfirmationDialog from "@/components/ui/confirmation-dialog";
import { createCompany, updateCompany, deleteCompany } from "@/lib/actions/companies";
import Link from "next/link";

type Company = {
  id: string;
  name: string;
  logoUrl: string | null;
  primaryColor: string;
  emailFrom: string | null;
  language: "TR" | "EN";
  userCount: number;
};

export default function CompaniesManager({
  companies,
  lang,
  sessionRole,
}: {
  companies: Company[];
  lang: "TR" | "EN";
  sessionRole?: string | null;
}) {
  const t = getT(lang);
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Company | null>(null);
  const isFounder = sessionRole === "FOUNDER";

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-slate-500">{t.adminCompaniesCount(companies.length)}</p>
        {isFounder && (
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700">
              <Plus className="h-4 w-4" />
              {t.adminCompanyAdd}
            </DialogTrigger>
            <DialogContent className="bg-white border-slate-200 text-slate-900">
              <DialogHeader>
                <DialogTitle>{t.adminCompanyNew}</DialogTitle>
              </DialogHeader>
              <CompanyForm lang={lang} mode="create" onDone={() => setAddOpen(false)} />
            </DialogContent>
          </Dialog>
        )}
      </div>

      {companies.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white py-12 text-center text-slate-500 shadow-sm">
          {t.adminCompaniesEmpty}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                {t.adminCompanyColHeaders.map((h, i) => (
                  <th
                    key={i}
                    className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {companies.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-white"
                        style={{ backgroundColor: c.primaryColor }}
                      >
                        {c.logoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={c.logoUrl} alt="" className="h-5 w-5 object-contain" />
                        ) : (
                          <Building2 className="h-4 w-4" />
                        )}
                      </div>
                      <span className="text-sm font-medium text-slate-900">{c.name}</span>
                      <span
                        className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                        title={lang === "EN" ? "Training content language" : "Eğitim içerik dili"}
                      >
                        {c.language}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      {c.userCount}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className="inline-block h-5 w-5 rounded-full border border-slate-200"
                      style={{ backgroundColor: c.primaryColor }}
                      title={c.primaryColor}
                    />
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {isFounder && (
                        <>
                          <Link
                            href={`/admin/companies/${c.id}/smtp`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-blue-600"
                            title={lang === "EN" ? "SMTP Settings" : "SMTP Ayarları"}
                          >
                            <Mail className="h-4 w-4" />
                          </Link>
                          <button
                            onClick={() => setEditing(c)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-blue-600"
                            title={t.adminCompanyEdit}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <DeleteCompanyButton company={c} lang={lang} />
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="bg-white border-slate-200 text-slate-900">
          <DialogHeader>
            <DialogTitle>{t.adminCompanyEdit}</DialogTitle>
          </DialogHeader>
          {editing && (
            <CompanyForm
              lang={lang}
              mode="edit"
              company={editing}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CompanyForm({
  lang,
  mode,
  company,
  onDone,
}: {
  lang: "TR" | "EN";
  mode: "create" | "edit";
  company?: Company;
  onDone: () => void;
}) {
  const t = getT(lang);
  const action = mode === "create" ? createCompany : updateCompany;
  const [state, formAction, pending] = useActionState(action, undefined);

  useEffect(() => {
    if (state?.success) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form action={formAction} className="mt-2 space-y-4">
      {mode === "edit" && <input type="hidden" name="id" value={company!.id} />}

      <div className="space-y-2">
        <Label className="text-slate-700">{t.adminCompanyName}</Label>
        <Input
          name="name"
          defaultValue={company?.name ?? ""}
          placeholder="Acme A.Ş."
          className="bg-white border-slate-300 text-slate-900"
          required
        />
      </div>

      <div className="space-y-2">
        <Label className="text-slate-700">{lang === "EN" ? "Training content language" : "Eğitim içerik dili"}</Label>
        <div className="flex gap-2">
          {(["TR", "EN"] as const).map((l) => (
            <label
              key={l}
              className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm has-checked:border-blue-600 has-checked:bg-blue-50 has-checked:text-blue-700"
            >
              <input type="radio" name="language" value={l} defaultChecked={(company?.language ?? "TR") === l} className="accent-blue-600" />
              {l === "TR" ? "Türkçe (TR)" : "English (EN)"}
            </label>
          ))}
        </div>
        <p className="text-xs text-slate-400">
          {lang === "EN"
            ? "Employees of this company see the trainings in this language."
            : "Bu şirketin çalışanları eğitimleri bu dilde görür."}
        </p>
      </div>

      <div className="space-y-2">
        <Label className="text-slate-700">{t.adminCompanyColor}</Label>
        <input
          name="primaryColor"
          type="color"
          defaultValue={company?.primaryColor ?? "#2563eb"}
          className="h-9 w-full cursor-pointer rounded-md border border-slate-300 bg-white p-1"
        />
      </div>

      <div className="space-y-2">
        <Label className="text-slate-700">{t.adminCompanyLogo}</Label>
        <Input
          name="logoUrl"
          defaultValue={company?.logoUrl ?? ""}
          placeholder="https://…/logo.png"
          className="bg-white border-slate-300 text-slate-900"
        />
      </div>

      <div className="space-y-2">
        <Label className="text-slate-700">{t.adminCompanyEmailFrom}</Label>
        <Input
          name="emailFrom"
          defaultValue={company?.emailFrom ?? ""}
          placeholder={t.adminCompanyEmailFromHint}
          className="bg-white border-slate-300 text-slate-900"
        />
      </div>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          {t.adminCompanyCancel}
        </Button>
        <Button type="submit" disabled={pending} className="bg-blue-600 hover:bg-blue-700">
          {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {t.adminCompanySave}
        </Button>
      </div>
    </form>
  );
}

function DeleteCompanyButton({ company, lang }: { company: Company; lang: "TR" | "EN" }) {
  const t = getT(lang);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const res = await deleteCompany(company.id);
      if (res?.error) {
        toast.error(res.error);
      }
      setOpen(false);
    });
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
        title={t.adminCompanyDeleteConfirm(company.name)}
      >
        <Trash2 className="h-4 w-4" />
      </button>
      <ConfirmationDialog
        open={open}
        onOpenChange={setOpen}
        title={t.actionDelete}
        description={t.adminCompanyDeleteConfirm(company.name)}
        confirmLabel={t.actionDelete}
        cancelLabel={t.adminCompanyCancel}
        destructive
        onConfirm={handleConfirm}
        loading={pending}
      />
    </>
  );
}
