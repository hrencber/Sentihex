"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Film,
  Loader2,
  Pencil,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import ConfirmationDialog from "@/components/ui/confirmation-dialog";
import {
  addTrainingVideo,
  deleteTrainingVideo,
  moveTrainingVideo,
  renameTrainingVideo,
} from "@/lib/actions/trainings";

type Video = {
  id: string;
  title: string;
  sizeBytes: number;
  durationSec: number | null;
  contentType: string;
  url: string | null;
};

// Tarayıcıların ortak oynatabildiği kapsayıcılar. Codec uyumu ayrıca
// dosyanın tarayıcıda gerçekten açılıp açılamadığıyla (metadata) denetlenir.
const ACCEPT = "video/mp4,video/webm,video/quicktime,video/ogg,.mp4,.m4v,.webm,.mov,.ogv";
const TYPE_BY_EXT: Record<string, string> = {
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  ogv: "video/ogg",
};
const MAX_BYTES = 5 * 1024 * 1024 * 1024;

const T = {
  TR: {
    drop: "Video yüklemek için tıklayın veya sürükleyip bırakın",
    formats: "MP4 (H.264/H.265), WebM (VP9/AV1), MOV · en fazla 5 GB",
    titlePh: "Video başlığı (boş bırakılırsa dosya adı)",
    checking: "Video kontrol ediliyor...",
    uploading: "Yükleniyor",
    saving: "Kaydediliyor...",
    added: "Video eklendi.",
    badType: "Desteklenmeyen dosya türü. MP4, WebM veya MOV yükleyin.",
    tooBig: "Dosya 5 GB'tan büyük.",
    codec:
      "Bu video tarayıcıda oynatılamıyor (desteklenmeyen codec, örn. bazı HEVC/ProRes dosyaları). Videoyu MP4 (H.264) olarak dışa aktarıp tekrar yükleyin.",
    empty: "Henüz video yok. Eğitimi yayınlamak için en az bir video ekleyin.",
    preview: "Önizle",
    hide: "Gizle",
    del: "Sil",
    delTitle: "Videoyu Sil",
    delDesc: "Video ve bu videodaki çalışan ilerlemeleri kalıcı olarak silinecek. Devam?",
    cancel: "İptal",
    rename: "Yeniden adlandır",
    unknownDur: "süre ?",
  },
  EN: {
    drop: "Click or drag & drop to upload a video",
    formats: "MP4 (H.264/H.265), WebM (VP9/AV1), MOV · up to 5 GB",
    titlePh: "Video title (file name if left empty)",
    checking: "Checking video...",
    uploading: "Uploading",
    saving: "Saving...",
    added: "Video added.",
    badType: "Unsupported file type. Upload MP4, WebM or MOV.",
    tooBig: "File is larger than 5 GB.",
    codec:
      "This video can't be played in the browser (unsupported codec, e.g. some HEVC/ProRes files). Export it as MP4 (H.264) and upload again.",
    empty: "No videos yet. Add at least one video to publish the training.",
    preview: "Preview",
    hide: "Hide",
    del: "Delete",
    delTitle: "Delete Video",
    delDesc: "The video and employee progress on it will be permanently deleted. Continue?",
    cancel: "Cancel",
    rename: "Rename",
    unknownDur: "duration ?",
  },
} as const;

function fmtDuration(sec: number | null, unknown: string) {
  if (!sec) return unknown;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

function fmtBytes(b: number) {
  if (b >= 1024 ** 3) return `${(b / 1024 ** 3).toFixed(2)} GB`;
  if (b >= 1024 ** 2) return `${(b / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(b / 1024))} KB`;
}

/** Dosyayı tarayıcıda açmayı dener: süre + gerçekten çözülebiliyor mu (codec). */
function probeVideo(file: File): Promise<{ ok: boolean; durationSec: number | null }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.muted = true;
    const done = (ok: boolean) => {
      const d = Number.isFinite(v.duration) && v.duration > 0 ? Math.round(v.duration) : null;
      URL.revokeObjectURL(url);
      v.removeAttribute("src");
      resolve({ ok, durationSec: d });
    };
    const timer = setTimeout(() => done(false), 20000);
    v.onloadedmetadata = () => {
      clearTimeout(timer);
      // Görüntü boyutu 0 ise tarayıcı video akışını çözemiyor (yalnızca ses vb.)
      done(v.videoWidth > 0 && v.videoHeight > 0);
    };
    v.onerror = () => {
      clearTimeout(timer);
      done(false);
    };
    v.src = url;
  });
}

function safeFileName(name: string) {
  const dot = name.lastIndexOf(".");
  const base = (dot > 0 ? name.slice(0, dot) : name)
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : "mp4";
  return `${base || "video"}.${ext}`;
}

export default function VideoManager({
  trainingId,
  ui,
  videos,
}: {
  trainingId: string;
  ui: "TR" | "EN";
  videos: Video[];
}) {
  const t = T[ui];
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [phase, setPhase] = useState<"idle" | "checking" | "uploading" | "saving">("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; value: string } | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const busy = phase !== "idle";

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
      const blob = await upload(`trainings/${trainingId}/${safeFileName(file.name)}`, file, {
        access: "private",
        contentType,
        handleUploadUrl: "/api/admin/trainings/upload",
        clientPayload: trainingId,
        multipart: file.size > 50 * 1024 * 1024,
        onUploadProgress: (e) => setProgress(Math.round(e.percentage)),
      });

      setPhase("saving");
      const res = await addTrainingVideo({
        trainingId,
        pathname: blob.pathname,
        title: title.trim() || file.name.replace(/\.[^.]+$/, ""),
        durationSec: probe.durationSec,
      });
      if (res.error) throw new Error(res.error);
      toast.success(t.added);
      setTitle("");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPhase("idle");
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function run(fn: () => Promise<{ error?: string }>) {
    start(async () => {
      const res = await fn();
      if (res.error) toast.error(res.error);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {/* Video listesi */}
      {videos.length === 0 ? (
        <p className="text-sm text-slate-500">{t.empty}</p>
      ) : (
        <ol className="space-y-2">
          {videos.map((v, i) => (
            <li key={v.id} className="rounded-xl border border-slate-200">
              <div className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                  {i + 1}
                </span>
                <Film className="h-4 w-4 flex-shrink-0 text-slate-400" />
                {renaming?.id === v.id ? (
                  <form
                    className="flex min-w-0 flex-1 items-center gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const value = renaming.value;
                      setRenaming(null);
                      run(() => renameTrainingVideo(v.id, value));
                    }}
                  >
                    <input
                      autoFocus
                      value={renaming.value}
                      onChange={(e) => setRenaming({ id: v.id, value: e.target.value })}
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2 py-1 text-sm"
                    />
                    <button type="submit" className="rounded-lg p-1 text-green-600 hover:bg-green-50">
                      <Check className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => setRenaming(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                      <X className="h-4 w-4" />
                    </button>
                  </form>
                ) : (
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-800">{v.title}</p>
                    <p className="text-xs text-slate-400">
                      {fmtDuration(v.durationSec, t.unknownDur)} · {fmtBytes(v.sizeBytes)} · {v.contentType.replace("video/", "")}
                    </p>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <button
                    title={previewId === v.id ? t.hide : t.preview}
                    onClick={() => setPreviewId(previewId === v.id ? null : v.id)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                    disabled={!v.url}
                  >
                    {previewId === v.id ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <button
                    title={t.rename}
                    onClick={() => setRenaming({ id: v.id, value: v.title })}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => run(() => moveTrainingVideo(v.id, "up"))}
                    disabled={i === 0 || pending}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => run(() => moveTrainingVideo(v.id, "down"))}
                    disabled={i === videos.length - 1 || pending}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    title={t.del}
                    onClick={() => setDeleteId(v.id)}
                    className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {previewId === v.id && v.url && (
                <div className="border-t border-slate-100 bg-slate-900 p-2">
                  <video src={v.url} controls preload="metadata" className="mx-auto max-h-[360px] w-full rounded-lg" />
                </div>
              )}
            </li>
          ))}
        </ol>
      )}

      {/* Yükleme alanı */}
      <div className="space-y-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t.titlePh}
          disabled={busy}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f && !busy) handleFile(f);
          }}
          className={`flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
            dragOver ? "border-blue-500 bg-blue-50" : "border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40"
          } disabled:cursor-not-allowed`}
        >
          {busy ? (
            <>
              <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
              <span className="text-sm font-medium text-slate-700">
                {phase === "checking" ? t.checking : phase === "saving" ? t.saving : `${t.uploading} %${progress}`}
              </span>
              {phase === "uploading" && (
                <span className="h-1.5 w-64 overflow-hidden rounded-full bg-slate-200">
                  <span className="block h-full rounded-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} />
                </span>
              )}
            </>
          ) : (
            <>
              <UploadCloud className="h-7 w-7 text-blue-600" />
              <span className="text-sm font-medium text-slate-700">{t.drop}</span>
              <span className="text-xs text-slate-400">{t.formats}</span>
            </>
          )}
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
        {error && (
          <div className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
            {error}
          </div>
        )}
      </div>

      <ConfirmationDialog
        open={!!deleteId}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title={t.delTitle}
        description={t.delDesc}
        confirmLabel={t.del}
        cancelLabel={t.cancel}
        loading={pending}
        onConfirm={() => {
          const id = deleteId;
          setDeleteId(null);
          if (id) run(() => deleteTrainingVideo(id));
        }}
      />
    </div>
  );
}
