"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { AlertCircle, Loader2 } from "lucide-react";

type Dept = { id: string; key: string; nameTr: string; nameEn: string; isGeneral: boolean };
type Action = (prev: unknown, formData: FormData) => Promise<{ error?: string; success?: boolean }>;

const T = {
  TR: {
    title: "Eğitim başlığı",
    titlePh: "Örn. KVKK Temel Eğitimi",
    description: "Açıklama",
    descPh: "Çalışanların eğitim kartında göreceği kısa açıklama",
    language: "İçerik dili",
    langHint: "Yalnızca dili bu olan şirketlerin çalışanlarına gösterilir.",
    tr: "Türkçe",
    en: "İngilizce",
    departments: "Departmanlar",
    deptHint: "Genel seçilirse tüm çalışanlar görür.",
    mandatory: "Zorunlu eğitim",
    dueDate: "Son tarih (isteğe bağlı)",
    published: "Yayında (çalışanlar görebilir)",
    publishHint: "Yayınlamak için en az bir video gerekir.",
    create: "Oluştur ve videoları ekle",
    save: "Kaydet",
    saved: "Eğitim kaydedildi.",
  },
  EN: {
    title: "Training title",
    titlePh: "e.g. Data Protection Basics",
    description: "Description",
    descPh: "Short description shown on the employee's training card",
    language: "Content language",
    langHint: "Only shown to employees of companies with this language.",
    tr: "Turkish",
    en: "English",
    departments: "Departments",
    deptHint: "If General is selected, all employees see it.",
    mandatory: "Mandatory training",
    dueDate: "Due date (optional)",
    published: "Published (visible to employees)",
    publishHint: "At least one video is required to publish.",
    create: "Create and add videos",
    save: "Save",
    saved: "Training saved.",
  },
} as const;

export default function TrainingForm({
  action,
  ui,
  departments,
  mode,
  initial,
}: {
  action: Action;
  ui: "TR" | "EN";
  departments: Dept[];
  mode: "create" | "edit";
  initial: {
    title?: string;
    description?: string | null;
    language: "TR" | "EN";
    departmentIds: string[];
    mandatory: boolean;
    dueDate?: string | null;
    published?: boolean;
    videoCount?: number;
  };
}) {
  const t = T[ui];
  const [state, formAction, pending] = useActionState(action, undefined);

  useEffect(() => {
    if (state?.success) toast.success(t.saved);
  }, [state, t.saved]);

  const input =
    "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20";
  const label = "mb-1.5 block text-sm font-medium text-slate-700";

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label className={label} htmlFor="title">
          {t.title}
        </label>
        <input id="title" name="title" required defaultValue={initial.title} placeholder={t.titlePh} className={input} />
      </div>

      <div>
        <label className={label} htmlFor="description">
          {t.description}
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          defaultValue={initial.description ?? ""}
          placeholder={t.descPh}
          className={input}
        />
      </div>

      <fieldset>
        <legend className={label}>{t.language}</legend>
        <div className="flex gap-2">
          {(["TR", "EN"] as const).map((l) => (
            <label
              key={l}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm has-checked:border-blue-600 has-checked:bg-blue-50 has-checked:text-blue-700"
            >
              <input type="radio" name="language" value={l} defaultChecked={initial.language === l} className="accent-blue-600" />
              {l === "TR" ? t.tr : t.en}
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-slate-400">{t.langHint}</p>
      </fieldset>

      <fieldset>
        <legend className={label}>{t.departments}</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {departments.map((d) => (
            <label
              key={d.id}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm has-checked:border-blue-600 has-checked:bg-blue-50"
            >
              <input
                type="checkbox"
                name="departmentIds"
                value={d.id}
                defaultChecked={initial.departmentIds.includes(d.id)}
                className="accent-blue-600"
              />
              <span className="truncate">
                {ui === "EN" ? d.nameEn : d.nameTr}
                {d.isGeneral && " ★"}
              </span>
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-slate-400">{t.deptHint}</p>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" name="mandatory" defaultChecked={initial.mandatory} className="h-4 w-4 accent-blue-600" />
          {t.mandatory}
        </label>
        <div>
          <label className={label} htmlFor="dueDate">
            {t.dueDate}
          </label>
          <input id="dueDate" name="dueDate" type="date" defaultValue={initial.dueDate ?? ""} className={input} />
        </div>
      </div>

      {mode === "edit" && (
        <div>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              name="published"
              defaultChecked={initial.published}
              disabled={(initial.videoCount ?? 0) === 0}
              className="h-4 w-4 accent-green-600"
            />
            {t.published}
          </label>
          {(initial.videoCount ?? 0) === 0 && <p className="mt-1 text-xs text-slate-400">{t.publishHint}</p>}
        </div>
      )}

      {state?.error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          {state.error}
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {mode === "create" ? t.create : t.save}
      </button>
    </form>
  );
}
