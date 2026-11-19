"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, Lock, RotateCcw } from "lucide-react";
import { getT } from "@/lib/i18n";
import type { Lang } from "@/lib/quiz";

const COMPLETION_THRESHOLD = 100; // videonun tamamı izlenmeli (%100)
const SEEK_TOLERANCE = 1; // saniye — ufak oynamalara tolerans

export default function VideoPlayer({
  alreadyCompleted,
  lang,
  src,
}: {
  alreadyCompleted: boolean;
  lang: Lang;
  /** Admin'in yüklediği video (imzalı link); yoksa varsayılan dosya */
  src?: string;
}) {
  const t = getT(lang);
  // Türkçe kullanıcılara Türkçe video, diğerlerine (EN) varsayılan video.
  const videoSrc =
    src ?? (lang === "EN" ? "/video/phishing-awareness.mp4" : "/video/phishing-awareness_tr.mp4");
  const videoRef = useRef<HTMLVideoElement>(null);
  const router = useRouter();
  const [watchedPct, setWatchedPct] = useState(alreadyCompleted ? 100 : 0);
  const [completed, setCompleted] = useState(alreadyCompleted);
  const [saving, setSaving] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const lastSavedRef = useRef(-1);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // İzlenen en uzak nokta (saniye) — ileri sarmayı bunun ötesine kapatır
  const maxTimeRef = useRef(0);
  const completedRef = useRef(alreadyCompleted);
  useEffect(() => {
    completedRef.current = completed;
  }, [completed]);

  const saveProgress = useCallback(async (pct: number) => {
    if (Math.abs(pct - lastSavedRef.current) < 2 && pct < COMPLETION_THRESHOLD && pct > 0) return;
    lastSavedRef.current = pct;
    setSaving(true);
    try {
      await fetch("/api/video-progress", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ watchedPct: pct }),
      });
    } finally {
      setSaving(false);
    }
  }, []);

  // Süre yüklendiğinde: tamamlanmadıysa baştan başlat, otomatik oynat
  const handleLoadedMetadata = useCallback(() => {
    const video = videoRef.current;
    if (!video || !video.duration) return;
    if (completedRef.current) {
      maxTimeRef.current = video.duration; // tamamlandı → serbest
    } else {
      maxTimeRef.current = 0;
      try {
        video.currentTime = 0;
      } catch {}
      // Otomatik başlat (tarayıcı izin verirse)
      video.play().catch(() => {});
    }
  }, []);

  const handleTimeUpdate = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.duration === 0) return;

    if (
      video.currentTime > maxTimeRef.current &&
      video.currentTime - maxTimeRef.current < 1.5
    ) {
      maxTimeRef.current = video.currentTime;
    }

    const maxPct = (maxTimeRef.current / video.duration) * 100;
    setWatchedPct(maxPct);

    if (maxPct >= COMPLETION_THRESHOLD && !completedRef.current) {
      setCompleted(true);
      saveProgress(maxPct);
    } else if (!completedRef.current) {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => saveProgress(maxPct), 5000);
    }
  }, [saveProgress]);

  // Video sonuna gelindiğinde tamamlandı say (%100). Float yüzünden son
  // timeupdate %99.x'te kalabileceği için bitiş olayı %100'ü garantiler.
  const handleEnded = useCallback(() => {
    const video = videoRef.current;
    if (video) maxTimeRef.current = video.duration;
    setWatchedPct(100);
    if (!completedRef.current) {
      setCompleted(true);
      saveProgress(100);
    }
  }, [saveProgress]);

  // İzlenen en uzak noktanın ötesine ileri sarmayı engelle
  const handleSeeking = useCallback(() => {
    const video = videoRef.current;
    if (!video || completedRef.current) return;
    if (video.currentTime > maxTimeRef.current + SEEK_TOLERANCE) {
      video.currentTime = maxTimeRef.current;
      setBlocked(true);
      if (blockTimerRef.current) clearTimeout(blockTimerRef.current);
      blockTimerRef.current = setTimeout(() => setBlocked(false), 2500);
    }
  }, []);

  // Pencere arkaplana alınırsa / odak kaybolursa videoyu DURAKLAT (başa sarma yok —
  // kullanıcı geri döndüğünde kaldığı yerden devam eder). İlerleme korunur.
  const pauseVideo = useCallback(() => {
    const video = videoRef.current;
    if (!video || completedRef.current) return;
    if (!video.paused) video.pause();
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) pauseVideo();
    };
    const onBlur = () => pauseVideo();

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (blockTimerRef.current) clearTimeout(blockTimerRef.current);
    };
  }, [pauseVideo]);

  return (
    <div className="space-y-4">
      <div className="relative rounded-xl overflow-hidden bg-black border border-slate-200 shadow-sm">
        <video
          ref={videoRef}
          className="w-full aspect-video"
          controls
          autoPlay
          playsInline
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleEnded}
          onSeeking={handleSeeking}
          onError={() => setLoadError(true)}
          onContextMenu={(e) => e.preventDefault()}
          controlsList="nodownload noplaybackrate"
          disablePictureInPicture
        >
          <source src={videoSrc} type={src ? undefined : "video/mp4"} />
          {t.videoUnsupported}
        </video>

        {loadError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/95 px-6 text-center text-white">
            <RotateCcw className="h-6 w-6 text-red-400" />
            <p className="text-sm">{t.videoLoadError}</p>
          </div>
        )}

        {/* İleri sarma engellendi uyarısı */}
        {blocked && (
          <div className="absolute inset-x-0 top-3 mx-auto flex w-fit items-center gap-2 rounded-full bg-slate-900/90 px-4 py-2 text-sm text-white shadow-lg">
            <Lock className="h-4 w-4 text-amber-400" />
            {t.seekBlocked}
          </div>
        )}

      </div>

      {/* İlerleme + bilgi notu */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-500">{t.watchProgress}</span>
          <div className="flex items-center gap-2">
            {saving && <Loader2 className="w-3 h-3 text-slate-400 animate-spin" />}
            <span className={completed ? "text-green-600 font-medium" : "text-slate-600"}>
              %{Math.round(watchedPct)}
            </span>
          </div>
        </div>
        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${completed ? "bg-green-500" : "bg-blue-500"}`}
            style={{ width: `${watchedPct}%` }}
          />
        </div>
        {!completed && (
          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <Lock className="h-3 w-3" />
            {t.noSeekNote}
          </p>
        )}
      </div>

      {completed && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
            <div>
              <p className="text-green-700 font-medium">{t.videoDone}</p>
              <p className="text-green-600/80 text-sm">{t.videoDoneDesc}</p>
            </div>
          </div>
          <Button
            onClick={() => router.push("/quiz")}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            {t.startQuizArrow}
          </Button>
        </div>
      )}
    </div>
  );
}
