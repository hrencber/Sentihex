"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Lock, PlayCircle, Trophy } from "lucide-react";
import ConfettiEffect from "@/components/ConfettiEffect";

export type PlayerVideo = {
  id: string;
  title: string;
  url: string | null;
  durationSec: number | null;
  positionSec: number;
  maxSec: number;
  watchedPct: number;
  completed: boolean;
};

const T = {
  TR: {
    lesson: "Ders",
    of: "/",
    completed: "Tamamlandı",
    locked: "İleri sarma, izlediğiniz noktadan öteye kapalı.",
    allDone: "Tebrikler! Bu eğitimi tamamladınız.",
    allDoneSub: "Tüm videoları izlediniz. Eğitimlerim sayfasına dönebilirsiniz.",
    next: "Sonraki video",
    loadError: "Video yüklenemedi. Sayfayı yenileyin; sorun sürerse yöneticinize bildirin.",
    progress: "Eğitim ilerlemesi",
    resumeFrom: "Kaldığınız yerden devam ediliyor",
  },
  EN: {
    lesson: "Lesson",
    of: "/",
    completed: "Completed",
    locked: "Skipping ahead past the point you've watched is disabled.",
    allDone: "Congratulations! You've completed this training.",
    allDoneSub: "You've watched all videos. You can go back to My Trainings.",
    next: "Next video",
    loadError: "Video could not be loaded. Refresh the page; if it persists, contact your administrator.",
    progress: "Training progress",
    resumeFrom: "Resuming where you left off",
  },
} as const;

function fmt(sec: number | null) {
  if (!sec) return "";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function TrainingPlayer({
  videos: initialVideos,
  initialVideoId,
  ui,
}: {
  videos: PlayerVideo[];
  initialVideoId: string | null;
  ui: "TR" | "EN";
}) {
  const t = T[ui];
  const router = useRouter();
  const [videos, setVideos] = useState(initialVideos);
  const [currentId, setCurrentId] = useState(initialVideoId ?? initialVideos[0]?.id ?? null);
  const [blocked, setBlocked] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [resumed, setResumed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const maxRef = useRef(0);
  const lastSentRef = useRef(0);
  const blockTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const index = videos.findIndex((v) => v.id === currentId);
  const current = index >= 0 ? videos[index] : null;

  const overallPct = useMemo(() => {
    const w = videos.map((v) => Math.max(v.durationSec ?? 0, 1));
    const sum = w.reduce((a, b) => a + b, 0);
    const done = videos.reduce((a, v, i) => a + (v.completed ? 100 : Math.min(v.watchedPct, 100)) * w[i], 0);
    const all = videos.every((v) => v.completed);
    return all ? 100 : Math.min(99, Math.round(done / sum));
  }, [videos]);
  const allDone = videos.length > 0 && videos.every((v) => v.completed);

  const send = useCallback(
    async (opts?: { keepalive?: boolean }) => {
      const el = videoRef.current;
      if (!el || !current) return;
      lastSentRef.current = Date.now();
      try {
        const res = await fetch("/api/training-progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          keepalive: opts?.keepalive,
          body: JSON.stringify({
            videoId: current.id,
            positionSec: el.currentTime,
            // Tamamlanmış videoda serbest izleme (Infinity) → süreyi gönder
            maxSec: Number.isFinite(maxRef.current) ? maxRef.current : el.duration,
            durationSec: Number.isFinite(el.duration) ? el.duration : null,
          }),
        });
        if (!res.ok) return;
        const data: { watchedPct: number; maxSec: number; completed: boolean; justCompleted: boolean } =
          await res.json();
        setVideos((vs) =>
          vs.map((v) =>
            v.id === current.id
              ? { ...v, watchedPct: data.watchedPct, maxSec: data.maxSec, completed: data.completed, positionSec: el.currentTime }
              : v
          )
        );
        if (data.justCompleted) router.refresh();
      } catch {
        // ağ hatası: bir sonraki aralıkta tekrar denenir
      }
    },
    [current, router]
  );

  // Video değişince durumları sıfırla (render sırasında — effect gerekmez)
  const [seenId, setSeenId] = useState<string | null>(null);
  if (seenId !== currentId) {
    setSeenId(currentId);
    setLoadError(false);
    setResumed(false);
  }
  // İzlenen en ileri nokta, video öğesi yeni kaynağı yükleyince ayarlanır (onLoadedMetadata)

  // Sekme gizlenince duraklat + kaydet; sayfa kapanırken kaydet
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") {
        videoRef.current?.pause();
        send({ keepalive: true });
      }
    };
    const onUnload = () => send({ keepalive: true });
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onUnload);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onUnload);
    };
  }, [send]);

  function onLoadedMetadata() {
    const el = videoRef.current;
    if (!el || !current) return;
    maxRef.current = current.completed ? Infinity : current.maxSec;
    const start = current.completed ? 0 : Math.min(current.positionSec, Math.max(0, el.duration - 3));
    if (start > 5) {
      el.currentTime = start;
      setResumed(true);
    }
  }

  function onTimeUpdate() {
    const el = videoRef.current;
    if (!el) return;
    // Normal oynatmada izlenen en ileri nokta ilerler (atlama değil)
    if (el.currentTime > maxRef.current && el.currentTime - maxRef.current < 2) maxRef.current = el.currentTime;
    if (Date.now() - lastSentRef.current > 10_000 && !el.paused) send();
  }

  function onSeeking() {
    const el = videoRef.current;
    if (!el || maxRef.current === Infinity) return;
    if (el.currentTime > maxRef.current + 1) {
      el.currentTime = maxRef.current;
      setBlocked(true);
      if (blockTimer.current) clearTimeout(blockTimer.current);
      blockTimer.current = setTimeout(() => setBlocked(false), 2500);
    }
  }

  async function onEnded() {
    const el = videoRef.current;
    if (el && Number.isFinite(el.duration)) maxRef.current = Math.max(maxRef.current, el.duration);
    await send();
    const next = videos[index + 1];
    if (next) {
      setCurrentId(next.id);
    } else {
      setCelebrate(true);
    }
  }

  if (!current) return null;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      {celebrate && allDone && <ConfettiEffect />}

      <div className="min-w-0 space-y-4">
        <div className="overflow-hidden rounded-2xl bg-black shadow-lg">
          {current.url && !loadError ? (
            <video
              key={current.id}
              ref={videoRef}
              src={current.url}
              controls
              playsInline
              preload="metadata"
              controlsList="nodownload"
              onContextMenu={(e) => e.preventDefault()}
              onLoadedMetadata={onLoadedMetadata}
              onTimeUpdate={onTimeUpdate}
              onSeeking={onSeeking}
              onPause={() => send()}
              onEnded={onEnded}
              onError={() => setLoadError(true)}
              className="aspect-video w-full"
            />
          ) : (
            <div className="flex aspect-video items-center justify-center p-6 text-center text-sm text-slate-300">
              {t.loadError}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-blue-600">
              {t.lesson} {index + 1} {t.of} {videos.length}
            </p>
            <h2 className="text-lg font-semibold text-slate-900">{current.title}</h2>
            {resumed && <p className="text-xs text-slate-500">{t.resumeFrom}</p>}
          </div>
          {current.completed && videos[index + 1] && (
            <button
              onClick={() => setCurrentId(videos[index + 1].id)}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <PlayCircle className="h-4 w-4" />
              {t.next}
            </button>
          )}
        </div>

        {blocked && (
          <p className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            <Lock className="h-4 w-4" />
            {t.locked}
          </p>
        )}

        {allDone && (
          <div className="flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 p-4">
            <Trophy className="h-6 w-6 flex-shrink-0 text-green-600" />
            <div>
              <p className="font-semibold text-green-800">{t.allDone}</p>
              <p className="text-sm text-green-700">{t.allDoneSub}</p>
            </div>
          </div>
        )}
      </div>

      {/* Oynatma listesi */}
      <aside className="h-fit rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-4 py-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.progress}</span>
            <span className="font-semibold text-slate-800">%{overallPct}</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${allDone ? "bg-green-500" : "bg-blue-600"}`}
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>
        <ol className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto">
          {videos.map((v, i) => {
            const active = v.id === currentId;
            return (
              <li key={v.id}>
                <button
                  onClick={() => setCurrentId(v.id)}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                    active ? "bg-blue-50" : "hover:bg-slate-50"
                  }`}
                >
                  {v.completed ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-500" />
                  ) : active ? (
                    <PlayCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600" />
                  ) : (
                    <Circle className="mt-0.5 h-5 w-5 flex-shrink-0 text-slate-300" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm ${active ? "font-semibold text-blue-800" : "text-slate-800"}`}>
                      {i + 1}. {v.title}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                      {v.durationSec ? <span>{fmt(v.durationSec)}</span> : null}
                      {v.completed ? (
                        <span className="text-green-600">{t.completed}</span>
                      ) : v.watchedPct > 0 ? (
                        <span className="h-1 w-16 overflow-hidden rounded-full bg-slate-200">
                          <span className="block h-full bg-blue-500" style={{ width: `${v.watchedPct}%` }} />
                        </span>
                      ) : null}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </aside>
    </div>
  );
}
