import { Secret, TOTP } from "otpauth";
import QRCode from "qrcode";
import { encrypt, decrypt } from "@/lib/encryption";

// RFC 6238 TOTP — Google Authenticator, Microsoft Authenticator, Authy, 1Password vb.
// ile uyumlu standart ayarlar (SHA1 / 6 hane / 30 sn). Bu değerleri değiştirmek
// mevcut tüm kurulumları bozar.
const ISSUER = "Sentihex";
const DIGITS = 6;
const PERIOD = 30;
// Saat kaymasına tolerans: ±1 adım (±30 sn)
const WINDOW = 1;

function buildTotp(secretBase32: string, label: string): TOTP {
  return new TOTP({
    issuer: ISSUER,
    label,
    algorithm: "SHA1",
    digits: DIGITS,
    period: PERIOD,
    secret: Secret.fromBase32(secretBase32),
  });
}

/** Yeni rastgele 160-bit secret üretir; DB'ye yazılacak şifreli hali ve düz base32 halini döner. */
export function generateTotpSecret(): { encrypted: string; base32: string } {
  const base32 = new Secret({ size: 20 }).base32;
  return { encrypted: encrypt(base32, "TOTP_ENCRYPTION_KEY"), base32 };
}

export function decryptTotpSecret(encrypted: string): string {
  return decrypt(encrypted, "TOTP_ENCRYPTION_KEY");
}

/** Authenticator uygulamasının okutacağı otpauth:// URI'si için QR (data URL, PNG). */
export async function totpQrDataUrl(secretBase32: string, email: string): Promise<string> {
  const uri = buildTotp(secretBase32, email).toString();
  return QRCode.toDataURL(uri, { margin: 1, width: 220, errorCorrectionLevel: "M" });
}

/** Elle girmek isteyenler için secret'ı 4'lü gruplar halinde gösterir. */
export function formatSecretForDisplay(secretBase32: string): string {
  return secretBase32.replace(/(.{4})/g, "$1 ").trim();
}

/**
 * Kodu doğrular. Geçerliyse kabul edilen TOTP sayacını döner (tekrar kullanımı
 * engellemek için DB'de saklanır), değilse null.
 * `lastCounter` verilirse o sayaç ve öncesine ait kodlar reddedilir (replay koruması).
 */
export function verifyTotpCode(
  secretBase32: string,
  code: string,
  lastCounter: number | null
): number | null {
  const token = code.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(token)) return null;

  const totp = buildTotp(secretBase32, ISSUER);
  const delta = totp.validate({ token, window: WINDOW, afterCounter: lastCounter ?? undefined });
  if (delta === null) return null;
  return totp.counter() + delta;
}
