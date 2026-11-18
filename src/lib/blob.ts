import { issueSignedToken, presignUrl, type IssuedSignedToken } from "@vercel/blob";

// Eğitim videoları Vercel Blob'da PRIVATE olarak saklanır. Tarayıcıya, yalnızca
// giriş yapmış ve o eğitimi görmeye yetkili kullanıcının sayfasında, kısa ömürlü
// imzalı (presigned) URL verilir. Video doğrudan Blob CDN'inden akar (Range
// istekleri desteklenir) — uygulama sunucusu üzerinden geçmez, maliyet düşük kalır.

export const TRAINING_VIDEO_PREFIX = "trainings/";
export const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime", "video/ogg"];
export const MAX_VIDEO_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB

const READ_TTL_MS = 6 * 60 * 60 * 1000; // imzalı okuma linki ömrü: 6 saat
const REFRESH_BEFORE_MS = 60 * 60 * 1000; // bitimine 1 saat kala yenile

let cached: IssuedSignedToken | null = null;

/** Tüm eğitim videolarını okumaya yetkili, sunucuda önbelleklenen imza anahtarı. */
async function readToken(): Promise<IssuedSignedToken> {
  if (cached && cached.validUntil - Date.now() > REFRESH_BEFORE_MS) return cached;
  cached = await issueSignedToken({
    pathname: "*",
    operations: ["get"],
    validUntil: Date.now() + READ_TTL_MS,
  });
  return cached;
}

/** Private bir eğitim videosu için kısa ömürlü oynatma URL'si. */
export async function signedVideoUrl(pathname: string): Promise<string> {
  const token = await readToken();
  const { presignedUrl } = await presignUrl(token, {
    operation: "get",
    pathname,
    access: "private",
  });
  return presignedUrl;
}
