import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 16;
const TAG_LENGTH = 16;

// Hangi env değişkeninin anahtar olarak kullanılacağı. SMTP şifreleri ve
// 2FA (TOTP) secret'ları ayrı anahtarlarla şifrelenir.
export type EncryptionKeyName = "SMTP_ENCRYPTION_KEY" | "TOTP_ENCRYPTION_KEY";

function getKey(keyName: EncryptionKeyName): Buffer {
  const hex = process.env[keyName];
  if (!hex) {
    throw new Error(`${keyName} is not set. Generate one with: openssl rand -hex 32`);
  }
  const key = Buffer.from(hex, "hex");
  if (key.length !== 32) {
    throw new Error(`${keyName} must be a 64-character hex string (32 bytes)`);
  }
  return key;
}

/**
 * Encrypt plaintext using AES-256-GCM.
 * Returns a colon-separated string: iv:authTag:ciphertext (all hex-encoded).
 */
export function encrypt(
  plaintext: string,
  keyName: EncryptionKeyName = "SMTP_ENCRYPTION_KEY"
): string {
  const key = getKey(keyName);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

/**
 * Decrypt an AES-256-GCM payload produced by `encrypt()`.
 * Format: iv:authTag:ciphertext (all hex-encoded, colon-separated).
 */
export function decrypt(
  payload: string,
  keyName: EncryptionKeyName = "SMTP_ENCRYPTION_KEY"
): string {
  const key = getKey(keyName);
  const parts = payload.split(":");

  if (parts.length !== 3) {
    throw new Error("Invalid encrypted payload format — expected iv:tag:ciphertext");
  }

  const [ivHex, tagHex, dataHex] = parts;
  const iv = Buffer.from(ivHex, "hex");
  const tag = Buffer.from(tagHex, "hex");
  const data = Buffer.from(dataHex, "hex");

  if (iv.length !== IV_LENGTH) {
    throw new Error(`Invalid IV length: expected ${IV_LENGTH}, got ${iv.length}`);
  }
  if (tag.length !== TAG_LENGTH) {
    throw new Error(`Invalid auth tag length: expected ${TAG_LENGTH}, got ${tag.length}`);
  }

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
  return decrypted.toString("utf8");
}
