import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { Role } from "@/generated/prisma/client";

const SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET || "phishing-awareness-secret-key-2024"
);
const COOKIE_NAME = "pa_session";

// Şifre doğru girildi ama 2FA kodu henüz girilmedi: kısa ömürlü ara çerez.
// Bu çerez tek başına hiçbir sayfaya erişim vermez (proxy yalnızca pa_session'a bakar).
const PENDING_2FA_COOKIE = "pa_2fa_pending";
const PENDING_2FA_TTL_SEC = 10 * 60; // 10 dk

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: Role;
  language: string;
  companyId: string | null;
  companyName: string | null;
}

/**
 * Tam oturum çerezini oluşturur. Yalnızca 2FA doğrulamasından SONRA (veya zaten
 * 2FA'lı bir oturum yenilenirken, örn. dil değişimi) çağrılmalıdır — token'a
 * `mfa: true` eklenir; bu iddiası olmayan eski oturumlar geçersiz sayılır.
 */
export async function createSession(payload: SessionPayload) {
  const token = await new SignJWT({ ...payload, mfa: true } as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(SECRET);

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, SECRET);
    // 2FA zorunluluğundan önce açılmış oturumlar `mfa` içermez → yeniden giriş gerekir
    if (payload.mfa !== true) return null;
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

// ── 2FA ara adımı ────────────────────────────────────────────────────────────

// lang: giriş ekranında seçili dil — 2FA ekranı aynı dilde açılır
export async function createPending2fa(userId: string, lang: "TR" | "EN") {
  const token = await new SignJWT({ userId, lang, purpose: "2fa" })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(`${PENDING_2FA_TTL_SEC}s`)
    .sign(SECRET);

  const cookieStore = await cookies();
  cookieStore.set(PENDING_2FA_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: PENDING_2FA_TTL_SEC,
    path: "/",
  });
}

/** Şifresi doğrulanmış, 2FA bekleyen kullanıcı (yoksa / süresi dolduysa null). */
export async function getPending2fa(): Promise<{ userId: string; lang: "TR" | "EN" } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(PENDING_2FA_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, SECRET);
    if (payload.purpose !== "2fa" || typeof payload.userId !== "string") return null;
    return { userId: payload.userId, lang: payload.lang === "EN" ? "EN" : "TR" };
  } catch {
    return null;
  }
}

export async function deletePending2fa() {
  const cookieStore = await cookies();
  cookieStore.delete(PENDING_2FA_COOKIE);
}
