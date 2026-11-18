import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getPending2fa } from "@/lib/session";
import {
  decryptTotpSecret,
  formatSecretForDisplay,
  generateTotpSecret,
  totpQrDataUrl,
} from "@/lib/totp";
import TwoFactorForm from "./TwoFactorForm";

// Login'in 2. adımı. Şifre doğrulandıktan sonra gelinir (pa_2fa_pending çerezi).
// - 2FA kurulu değilse (yalnızca FOUNDER/ADMIN — onlar için zorunlu): QR + elle giriş
//   anahtarı gösterilir, ilk kod kurulumu tamamlar.
// - Kuruluysa: yalnızca 6 haneli kod istenir.
export default async function TwoFactorPage() {
  const pending = await getPending2fa();
  if (!pending) redirect("/login");
  const { userId, lang } = pending;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true, totpEnabled: true, totpSecret: true },
  });
  if (!user) redirect("/login");

  // Zorunlu kurulum yalnızca FOUNDER/ADMIN içindir. 2FA'sı kapalı bir USER
  // buraya düşerse (örn. bu arada admin sıfırladı) normal girişe geri gönder.
  if (!user.totpEnabled && user.role === "USER") redirect("/login");

  if (user.totpEnabled) {
    return <TwoFactorForm mode="verify" lang={lang} />;
  }

  // İlk kurulum: secret yoksa üret. Sayfa yenilense de aynı secret kullanılır,
  // böylece daha önce okutulmuş QR geçerli kalır. Koşullu yazım, eşzamanlı iki
  // isteğin farklı secret yazmasını engeller.
  let encrypted = user.totpSecret;
  if (!encrypted) {
    const fresh = generateTotpSecret();
    await prisma.user.updateMany({
      where: { id: user.id, totpSecret: null, totpEnabled: false },
      data: { totpSecret: fresh.encrypted, totpLastCounter: null },
    });
    const reread = await prisma.user.findUnique({ where: { id: user.id }, select: { totpSecret: true } });
    encrypted = reread?.totpSecret ?? fresh.encrypted;
  }

  const secret = decryptTotpSecret(encrypted);
  const qrDataUrl = await totpQrDataUrl(secret, user.email);

  return (
    <TwoFactorForm
      mode="setup"
      lang={lang}
      email={user.email}
      qrDataUrl={qrDataUrl}
      manualKey={formatSecretForDisplay(secret)}
    />
  );
}
