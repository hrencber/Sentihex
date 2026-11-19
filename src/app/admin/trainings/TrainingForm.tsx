"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { AlertCircle, Loader2 } from "lucide-react";

type Dept = { id: string; key: string; nameTr: string; nameEn: string; isGeneral: boolean };
type Action = (prev: unknown, formData: FormData) => Promise<{ error?: string; success?: boolean }>;
type Lang = "TR" | "EN";

const T = {
  TR: {
    languages: "Diller",
    langHint:
      "Eğitim hangi dillerde sunulacak? Çalışan, şirketinin dilindeki sürümü (başlık, açıklama ve videolar) görür. Phishing Awareness gibi iki dil de seçilebilir.",
    trLabel: "Türkçe (TR)",
    enLabel: "İngilizce (EN)",
    title: "Başlık",
    titlePh: { TR: "Örn. KVKK Temel Eğitimi", EN: "e.g. Data Protection Basics" },
    description: "Açıklama",
    descPh: "Çalışanların eğitim kartında göreceği kısa açıklama",
    departments: "Departmanlar",
    deptHint: "Genel seçilirse tüm çalışanlar görür.",
    mandatory: "Zorunlu eğitim",
    dueDate: "Son tarih (isteğe bağlı)",
    published: "Yayında (çalışanlar görebilir)",
    publishHint: "Yayınlamak için seçilen her dilde en az bir video gerekir.",
    create: "Oluştur ve videoları ekle",
    save: "Kaydet",
    saved: "Eğitim kaydedildi.",
    langVersion: { TR: "Türkçe sürüm", EN: "İngilizce sürüm" },
  },
  EN: {
    languages: "Languages",
    langHint:
      "Which languages is this training offered in? Employees see the version in their company's language (title, description and videos). Like Phishing Awareness, both can be selected.",
    trLabel: "Turkish (TR)",
    enLabel: "English (EN)",
    title: "Title",
    titlePh: { TR: "örn. KVKK Temel Eğitimi", EN: "e.g. Data Protection Basics" },
    description: "Description",
    descPh: "Short description shown on the employee's training card",
    departments: "Departments",
    deptHint: "If General is selected, all employees see it.",
    mandatory: "Mandatory training",
    dueDate: "Due date (optional)",
    published: "Published (visible to employees)",
    publishHint: "At least one video in every selected language is required to publish.",
    create: "Create and add videos",
    save: "Save",
    saved: "Training saved.",
    langVersion: { TR: "Turkish version", EN: "English version" },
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
  ui: Lang;
  departments: Dept[];
  mode: "create" | "edit";
  initial: {
    title?: string;
    description?: string | null;
    titleEn?: string | null;
    descriptionEn?: string | null;
    languages: Lang[];
    departmentIds: string[];
    mandatory: boolean;
    dueDate?: string | null;
    published?: boolean;
    /** Yayınlanabilir mi (seçili her dilde video var mı) */
    canPublish?: boolean;
  };
}) {
  const t = T[ui];
  const [state, setState] = useState<{ error?: string; success?: boolean } | undefined>(undefined);
  const [pending, start] = useTransition();
  const [langs, setLangs] = useState<Lang[]>(initial.languages.length ? initial.languages : ["TR"]);

  // Form, React'in otomatik form sıfırlaması OLMADAN gönderilir: doğrulama hatasında
  // girilen başlık/açıklama/seçimler kaybolmaz.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      const res = await action(state, fd);
      setState(res);
      if (res?.success) toast.success(t.saved);
    });
  }

  const input =
    "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20";
  const label = "mb-1.5 block text-sm font-medium text-slate-700";

  function toggle(l: Lang) {
    setLangs((cur) => {
      const next = cur.includes(l) ? cur.filter((x) => x !== l) : [...cur, l];
      return next.length ? (["TR", "EN"] as Lang[]).filter((x) => next.includes(x)) : cur; // en az bir dil
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <fieldset>
        <legend className={label}>{t.languages}</legend>
        <div className="flex flex-wrap gap-2">
          {(["TR", "EN"] as const).map((l) => (
            <label
              key={l}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm has-checked:border-blue-600 has-checked:bg-blue-50 has-checked:text-blue-700"
            >
              <input
                type="checkbox"
                name="languages"
                value={l}
                checked={langs.includes(l)}
                onChange={() => toggle(l)}
                className="accent-blue-600"
              />
              {l === "TR" ? t.trLabel : t.enLabel}
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-slate-400">{t.langHint}</p>
      </fieldset>

      {/* Her seçili dil için başlık + açıklama */}
      <div className={`grid gap-4 ${langs.length === 2 ? "md:grid-cols-2" : ""}`}>
        {langs.map((l) => {
          const suffix = l === "EN" ? "En" : "Tr";
          return (
            <div key={l} className="space-y-3 rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t.langVersion[l]}</p>
              <div>
                <label className={label} htmlFor={`title${suffix}`}>
                  {t.title} ({l})
                </label>
                <input
                  id={`title${suffix}`}
                  name={`title${suffix}`}
                  required
                  defaultValue={(l === "EN" ? initial.titleEn : initial.title) ?? ""}
                  placeholder={t.titlePh[l]}
                  className={input}
                />
              </div>
              <div>
                <label className={label} htmlFor={`description${suffix}`}>
                  {t.description} ({l})
                </label>
                <textarea
                  id={`description${suffix}`}
                  name={`description${suffix}`}
                  rows={3}
                  defaultValue={(l === "EN" ? initial.descriptionEn : initial.description) ?? ""}
                  placeholder={t.descPh}
                  className={input}
                />
              </div>
            </div>
          );
        })}
      </div>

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
              disabled={!initial.canPublish && !initial.published}
              className="h-4 w-4 accent-green-600"
            />
            {t.published}
          </label>
          {!initial.canPublish && <p className="mt-1 text-xs text-slate-400">{t.publishHint}</p>}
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
