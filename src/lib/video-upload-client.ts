"use client";

// Tarayıcıdan Vercel Blob'a video yükleme için ortak yardımcılar
// (eğitim videoları ve yerleşik Phishing Awareness videoları).

// Tarayıcıların ortak oynatabildiği kapsayıcılar. Codec uyumu ayrıca
// dosyanın tarayıcıda gerçekten açılıp açılamadığıyla (metadata) denetlenir.
export const ACCEPT = "video/mp4,video/webm,video/quicktime,video/ogg,.mp4,.m4v,.webm,.mov,.ogv";
export const TYPE_BY_EXT: Record<string, string> = {
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  ogv: "video/ogg",
};
export const MAX_BYTES = 5 * 1024 * 1024 * 1024;

/** Dosyayı tarayıcıda açmayı dener: süre + gerçekten çözülebiliyor mu (codec). */
export function probeVideo(file: File): Promise<{ ok: boolean; durationSec: number | null }> {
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

export function safeFileName(name: string) {
  const dot = name.lastIndexOf(".");
  const base = (dot > 0 ? name.slice(0, dot) : name)
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : "mp4";
  return `${base || "video"}.${ext}`;
}

