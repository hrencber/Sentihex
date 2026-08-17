import { randomBytes, createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

// Hoş geldin mailindeki "şifre belirle" linki için token ömrü.
// Şifre sıfırlama (15 dk) ile aynı PasswordResetToken tablosunu ve
// /reset-password akışını kullanır; ancak yeni çalışan maili hemen
// açmayabileceği için çok daha uzun tutulur.
const SETUP_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 gün

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Yeni (ya da yeniden davet edilen) kullanıcı için "şifre belirle" token'ı
 * üretir. Kullanıcının önceki kullanılmamış token'larını geçersiz kılar,
 * yeni bir token kaydeder ve ham (hash'lenmemiş) değeri döndürür — bu değer
 * yalnızca maildeki linke konur, DB'de yalnızca hash'i saklanır.
 */
export async function createAccountSetupToken(userId: string): Promise<string> {
  await prisma.passwordResetToken.updateMany({
    where: { userId, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date(0) },
  });

  const token = randomBytes(32).toString("hex");
  await prisma.passwordResetToken.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + SETUP_TOKEN_TTL_MS),
    },
  });

  return token;
}
