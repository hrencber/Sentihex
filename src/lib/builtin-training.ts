import { prisma } from "@/lib/prisma";
import { signedVideoUrl } from "@/lib/blob";

// Yerleşik Phishing Awareness eğitiminin düzenlenebilir ayarları (BuiltinTraining tablosu).
// Kayıt yoksa / video yüklenmemişse public/video altındaki varsayılan dosyalar kullanılır.

export const PHISHING_KEY = "phishing-awareness";
export const BUILTIN_VIDEO_PREFIX = `trainings/builtin-${PHISHING_KEY}/`;

const DEFAULT_VIDEO = {
  TR: "/video/phishing-awareness_tr.mp4",
  EN: "/video/phishing-awareness.mp4",
} as const;

export async function getPhishingSettings() {
  return prisma.builtinTraining.findUnique({ where: { key: PHISHING_KEY } });
}

/** Phishing eğitim videosunun oynatma adresi (yüklenmiş video varsa imzalı Blob linki). */
export async function phishingVideoSrc(lang: "TR" | "EN"): Promise<string> {
  const s = await getPhishingSettings();
  const path = lang === "EN" ? s?.videoEnPath : s?.videoTrPath;
  if (path) {
    try {
      return await signedVideoUrl(path);
    } catch (e) {
      console.error("Phishing videosu için imzalı link alınamadı, varsayılana dönülüyor:", e);
    }
  }
  return DEFAULT_VIDEO[lang];
}
