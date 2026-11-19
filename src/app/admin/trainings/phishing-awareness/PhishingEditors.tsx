"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { toast } from "sonner";
import { AlertCircle, ChevronDown, Loader2, RotateCcw, UploadCloud } from "lucide-react";
import {
  resetPhishingVideo,
  resetQuizScenario,
  savePhishingSettings,
  saveQuizScenario,
  setPhishingVideo,
} from "@/lib/actions/builtin-training";
import { ACCEPT, MAX_BYTES, TYPE_BY_EXT, probeVideo, safeFileName } from "@/lib/video-upload-client";

type UI = "TR" | "EN";
type LT = { TR: string; EN: string };
const FIELDS = ["title", "hint", "resultTitle", "explanation"] as const;
type Field = (typeof FIELDS)[number];

function fmt(sec: number | null) {
  if (!sec) return "";
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

// ── Video (TR / EN) ────────────────────────────────────────────────────────────

export function PhishingVideoSlot({
  lang,
  ui,
  custom,
  url,
  durationSec,
}: {
  lang: "TR" | "EN";
  ui: UI;
  custom: boolean;
  url: string;
  durationSec: number | null;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<"idle" | "checking" | "uploading" | "saving">("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const t =
    ui === "EN"
      ? {
          title: lang === "TR" ? "Turkish video" : "English video",
          custom: "Uploaded video",
          def: "Default video",
          replace: "Replace video",
          revert: "Revert to default",
          checking: "Checking...",
          uploading: "Uploading",
          saving: "Saving...",
          done: "Video updated.",
          reverted: "Default video restored.",
          badType: "Unsupported file type. Upload MP4, WebM or MOV.",
          tooBig: "File is larger than 5 GB.",
          codec: "This video can't be played in the browser (unsupported codec). Export it as MP4 (H.264).",
        }
      : {
          title: lang === "TR" ? "Türkçe video" : "İngilizce video",
          custom: "Yüklenen video",
          def: "Varsayılan video",
          replace: "Videoyu değiştir",
          revert: "Varsayılana dön",
          checking: "Kontrol ediliyor...",
          uploading: "Yükleniyor",
          saving: "Kaydediliyor...",
          done: "Video güncellendi.",
          reverted: "Varsayılan video geri yüklendi.",
          badType: "Desteklenmeyen dosya türü. MP4, WebM veya MOV yükleyin.",
          tooBig: "Dosya 5 GB'tan büyük.",
          codec: "Bu video tarayıcıda oynatılamıyor (desteklenmeyen codec). MP4 (H.264) olarak dışa aktarın.",
        };

  async function handleFile(file: File) {
    setError(null);
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const contentType = file.type || TYPE_BY_EXT[ext] || "";
    if (!Object.values(TYPE_BY_EXT).includes(contentType)) return setError(t.badType);
    if (file.size > MAX_BYTES) return setError(t.tooBig);
    setPhase("checking");
    const probe = await probeVideo(file);
    if (!probe.ok) {
      setPhase("idle");
      return setError(t.codec);
    }
    setPhase("uploading");
    setProgress(0);
    try {
      const blob = await upload(`trainings/builtin-phishing-awareness/${lang.toLowerCase()}-${safeFileName(file.name)}`, file, {
        access: "private",
        contentType,
        handleUploadUrl: "/api/admin/trainings/upload",
        clientPayload: "builtin:phishing-awareness",
        multipart: file.size > 50 * 1024 * 1024,
        onUploadProgress: (e) => setProgress(Math.round(e.percentage)),
      });
      setPhase("saving");
      const res = await setPhishingVideo({ lang, pathname: blob.pathname, durationSec: probe.durationSec });
      if (res.error) throw new Error(res.error);
      toast.success(t.done);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPhase("idle");
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const busy = phase !== "idle" || pending;
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-900">{t.title}</p>
          <p className="text-xs text-slate-500">
            {custom ? t.custom : t.def}
            {durationSec ? ` · ${fmt(durationSec)}` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          {custom && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                start(async () => {
                  const res = await resetPhishingVideo(lang);
                  if (res.error) toast.error(res.error);
                  else {
                    toast.success(t.reverted);
                    router.refresh();
                  }
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.revert}
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {phase === "idle" ? <UploadCloud className="h-3.5 w-3.5" /> : <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {phase === "checking"
              ? t.checking
              : phase === "uploading"
                ? `${t.uploading} %${progress}`
                : phase === "saving"
                  ? t.saving
                  : t.replace}
          </button>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
        </div>
      </div>
      <video src={url} controls preload="metadata" className="aspect-video w-full rounded-lg bg-black" />
      {error && (
        <div className="mt-2 flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
          {error}
        </div>
      )}
    </div>
  );
}

// ── Son tarih + geçme yüzdesi ─────────────────────────────────────────────────

export function PhishingSettingsForm({
  ui,
  dueDate,
  passPct,
}: {
  ui: UI;
  dueDate: string | null;
  passPct: number;
}) {
  const [state, action, pending] = useActionState(savePhishingSettings, undefined);
  const t =
    ui === "EN"
      ? { due: "Due date (optional)", pass: "Quiz pass percentage", save: "Save", saved: "Settings saved." }
      : { due: "Son tarih (isteğe bağlı)", pass: "Quiz geçme yüzdesi", save: "Kaydet", saved: "Ayarlar kaydedildi." };
  useEffect(() => {
    if (state?.success) toast.success(t.saved);
  }, [state, t.saved]);
  const input =
    "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20";
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <div>
        <label htmlFor="dueDate" className="mb-1.5 block text-sm font-medium text-slate-700">
          {t.due}
        </label>
        <input id="dueDate" name="dueDate" type="date" defaultValue={dueDate ?? ""} className={input} />
      </div>
      <div>
        <label htmlFor="passPct" className="mb-1.5 block text-sm font-medium text-slate-700">
          {t.pass}
        </label>
        <div className="relative">
          <input id="passPct" name="passPct" type="number" min={1} max={100} defaultValue={passPct} className={input} />
          <span className="pointer-events-none absolute right-3 top-2 text-sm text-slate-400">%</span>
        </div>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {t.save}
      </button>
      {state?.error && <p className="text-sm text-red-600 sm:col-span-3">{state.error}</p>}
    </form>
  );
}

// ── Quiz senaryoları (aç/kapa + TR/EN metin düzenleme) ───────────────────────

export type ScenarioEditData = {
  id: string;
  kind: "email" | "sms";
  correctAnswer: "PHISHING" | "LEGITIMATE";
  enabled: boolean;
  customized: boolean;
  current: Record<Field, LT>;
  base: Record<Field, LT>;
};

export function QuizScenarioEditor({ ui, items }: { ui: UI; items: ScenarioEditData[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const t =
    ui === "EN"
      ? {
          scenario: "Scenario",
          email: "Email",
          sms: "SMS",
          phishing: "Phishing",
          legit: "Legitimate",
          off: "Off",
          customized: "Edited",
        }
      : {
          scenario: "Senaryo",
          email: "E-posta",
          sms: "SMS",
          phishing: "Phishing",
          legit: "Güvenli",
          off: "Kapalı",
          customized: "Düzenlendi",
        };
  return (
    <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
      {items.map((s, i) => (
        <div key={s.id} className={s.enabled ? "" : "bg-slate-50"}>
          <button
            type="button"
            onClick={() => setOpenId(openId === s.id ? null : s.id)}
            className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50"
          >
            <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className={`truncate text-sm font-medium ${s.enabled ? "text-slate-900" : "text-slate-400 line-through"}`}>
                {s.current.title[ui]}
              </p>
              <p className="text-xs text-slate-500">
                {t.scenario} {i + 1} · {s.kind === "email" ? t.email : t.sms}
              </p>
            </div>
            {s.customized && (
              <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-medium text-blue-700">{t.customized}</span>
            )}
            {!s.enabled && (
              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600">{t.off}</span>
            )}
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                s.correctAnswer === "PHISHING" ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
              }`}
            >
              {s.correctAnswer === "PHISHING" ? t.phishing : t.legit}
            </span>
            <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${openId === s.id ? "rotate-180" : ""}`} />
          </button>
          {openId === s.id && <ScenarioForm key={JSON.stringify(s.current) + s.enabled} ui={ui} s={s} onDone={() => setOpenId(null)} />}
        </div>
      ))}
    </div>
  );
}

function ScenarioForm({ ui, s, onDone }: { ui: UI; s: ScenarioEditData; onDone: () => void }) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(s.enabled);
  const [texts, setTexts] = useState<Record<Field, LT>>(s.current);
  const [pending, start] = useTransition();
  const t =
    ui === "EN"
      ? {
          enabled: "Ask this scenario in the quiz",
          labels: { title: "Question title", hint: "Hint", resultTitle: "Result title", explanation: "Explanation" },
          save: "Save",
          reset: "Reset to default",
          saved: "Scenario saved.",
          resetDone: "Scenario reset to default.",
          visualNote: "The email/SMS visual itself is defined in code; texts shown around it can be edited here.",
        }
      : {
          enabled: "Bu senaryo quiz'de sorulsun",
          labels: { title: "Soru başlığı", hint: "İpucu", resultTitle: "Sonuç başlığı", explanation: "Açıklama" },
          save: "Kaydet",
          reset: "Varsayılana dön",
          saved: "Senaryo kaydedildi.",
          resetDone: "Senaryo varsayılana döndü.",
          visualNote: "E-posta/SMS görselinin kendisi kodda tanımlıdır; çevresindeki metinler buradan düzenlenebilir.",
        };
  const area =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

  return (
    <div className="space-y-4 border-t border-slate-100 bg-slate-50/60 px-4 py-4">
      <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="h-4 w-4 accent-blue-600" />
        {t.enabled}
      </label>
      {FIELDS.map((f) => (
        <div key={f} className="grid gap-2 sm:grid-cols-2">
          {(["TR", "EN"] as const).map((l) => (
            <div key={l}>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                {t.labels[f]} · {l}
              </label>
              <textarea
                rows={f === "explanation" ? 4 : f === "hint" ? 3 : 2}
                value={texts[f][l]}
                placeholder={s.base[f][l]}
                onChange={(e) => setTexts((x) => ({ ...x, [f]: { ...x[f], [l]: e.target.value } }))}
                className={area}
              />
            </div>
          ))}
        </div>
      ))}
      <p className="text-xs text-slate-400">{t.visualNote}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await saveQuizScenario({ id: s.id, enabled, texts });
              if (res.error) toast.error(res.error);
              else {
                toast.success(t.saved);
                onDone();
                router.refresh();
              }
            })
          }
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {t.save}
        </button>
        {(s.customized || !s.enabled) && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await resetQuizScenario(s.id);
                if (res.error) toast.error(res.error);
                else {
                  toast.success(t.resetDone);
                  onDone();
                  router.refresh();
                }
              })
            }
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RotateCcw className="h-4 w-4" />
            {t.reset}
          </button>
        )}
      </div>
    </div>
  );
}
