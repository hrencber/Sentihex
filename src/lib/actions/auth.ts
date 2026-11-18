"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createPending2fa, createSession, deleteSession, getSession } from "@/lib/session";

const loginErrors = {
  TR: {
    required: "E-posta ve şifre gereklidir.",
    invalid: "Geçersiz e-posta veya şifre.",
  },
  EN: {
    required: "Email and password are required.",
    invalid: "Invalid email or password.",
  },
} as const;

export async function login(prevState: unknown, formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const rawLang = formData.get("lang") as string;
  const lang: "TR" | "EN" = rawLang === "EN" ? "EN" : "TR";
  const err = loginErrors[lang];

  if (!email || !password) {
    return { error: err.required };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return { error: err.invalid };
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    return { error: err.invalid };
  }

  await deleteSession();

  // 2FA politikası:
  // - FOUNDER/ADMIN: her zaman zorunlu (kurulu değilse /login/2fa'da QR kurulumu).
  // - USER: isteğe bağlı — yalnızca Ayarlar'dan açtıysa kod istenir.
  // 2FA gerekiyorsa oturum burada AÇILMAZ; verifyTwoFactor() açar (lib/actions/two-factor.ts).
  const isAdmin = user.role === "FOUNDER" || user.role === "ADMIN";
  if (isAdmin || user.totpEnabled) {
    await createPending2fa(user.id, lang);
    redirect("/login/2fa");
  }

  const company = user.companyId
    ? await prisma.company.findUnique({ where: { id: user.companyId }, select: { name: true } })
    : null;
  await createSession({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    language: user.language === "EN" ? "EN" : "TR",
    companyId: user.companyId ?? null,
    companyName: company?.name ?? null,
  });
  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}

export async function changePassword(
  prevState: unknown,
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const session = await getSession();
  if (!session) return { error: "Oturum bulunamadı." };

  const current = formData.get("current") as string;
  const next = formData.get("next") as string;
  const confirm = formData.get("confirm") as string;
  const lang = (formData.get("lang") as string) === "EN" ? "EN" : "TR";

  const M =
    lang === "EN"
      ? {
          required: "Please fill in all fields.",
          minLen: "New password must be at least 8 characters.",
          digit: "New password must contain at least one number.",
          special: "New password must contain at least one special character.",
          mismatch: "New passwords do not match.",
        }
      : {
          required: "Tüm alanları doldurun.",
          minLen: "Yeni şifre en az 8 karakter olmalı.",
          digit: "Yeni şifre en az bir rakam içermeli.",
          special: "Yeni şifre en az bir özel karakter içermeli.",
          mismatch: "Yeni şifreler eşleşmiyor.",
        };

  if (!current || !next || !confirm) {
    return { error: M.required };
  }
  if (next.length < 8) {
    return { error: M.minLen };
  }
  if (!/\d/.test(next)) {
    return { error: M.digit };
  }
  if (!/[^A-Za-z0-9]/.test(next)) {
    return { error: M.special };
  }
  if (next !== confirm) {
    return { error: M.mismatch };
  }

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) return { error: "Kullanıcı bulunamadı." };

  const valid = await bcrypt.compare(current, user.password);
  if (!valid) return { error: "Mevcut şifre yanlış." };

  const hashed = await bcrypt.hash(next, 10);
  await prisma.user.update({ where: { id: user.id }, data: { password: hashed } });

  return { success: true };
}
