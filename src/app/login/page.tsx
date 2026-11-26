"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { login } from "@/lib/actions/auth";
import { requestPasswordReset } from "@/lib/actions/reset-password";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import BrandMark from "@/components/BrandMark";
import { AlertCircle, Loader2, Globe, KeyRound, CheckCircle2 } from "lucide-react";

type Lang = "TR" | "EN";

// login action'ının "geçersiz kimlik" mesajları (auth.ts ile aynı olmalı).
// "Şifremi unuttum" butonu yalnızca bu mesaj göründüğünde çıkar.
const INVALID_MESSAGES = ["Geçersiz e-posta veya şifre.", "Invalid email or password."];

const text = {
  TR: {
    subtitle: "Güvenlik Farkındalık Eğitimi",
    signIn: "Giriş Yap",
    email: "E-posta",
    password: "Şifre",
    submit: "Giriş Yap",
    submitting: "Giriş yapılıyor...",
    forgot: "Şifrenizi unuttuysanız IT departmanıyla iletişime geçin.",
    forgotBtn: "Şifremi unuttum",
    forgotSending: "Gönderiliyor...",
    forgotSent: "Eğer bu e-posta kayıtlıysa, şifre sıfırlama bağlantısı gönderildi.",
  },
  EN: {
    subtitle: "Security Awareness Training",
    signIn: "Sign In",
    email: "Email",
    password: "Password",
    submit: "Sign In",
    submitting: "Signing in...",
    forgot: "If you forgot your password, contact the IT department.",
    forgotBtn: "Forgot password",
    forgotSending: "Sending...",
    forgotSent: "If this email is registered, a password reset link has been sent.",
  },
} satisfies Record<Lang, Record<string, string>>;

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, undefined);
  const [lang, setLang] = useState<Lang>("TR");
  const [email, setEmail] = useState("");
  const [resetPending, startReset] = useTransition();
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    // Kayıtlı dil tercihini bir kez geri yükle (giriş öncesi oturum yok)
    const saved = localStorage.getItem("pa_lang");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved === "EN" || saved === "TR") setLang(saved);
  }, []);

  function changeLang(next: Lang) {
    setLang(next);
    localStorage.setItem("pa_lang", next);
  }

  const tr = text[lang];
  const showForgot = !!state?.error && INVALID_MESSAGES.includes(state.error);

  function handleForgot() {
    startReset(async () => {
      await requestPasswordReset(email, lang);
      setResetSent(true);
    });
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 via-slate-50 to-blue-100">
      {/* Dil seçici (modern segment) */}
      <div className="absolute right-5 top-5">
        <div className="flex items-center gap-1 rounded-full border border-white/70 bg-white/60 p-1 shadow-sm ring-1 ring-inset ring-white/80 backdrop-blur-xl">
          <span className="pl-2 pr-0.5 text-slate-400">
            <Globe className="h-4 w-4" />
          </span>
          {(["TR", "EN"] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => changeLang(l)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                lang === l
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-4 w-full max-w-md">
        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-brand-gradient shadow-lg shadow-blue-500/30">
            <BrandMark className="h-10 w-10 text-white" title="Sentihex" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Sentihex</h1>
          <p className="mt-1 text-sm text-slate-500">{tr.subtitle}</p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xl">
          <h2 className="mb-6 text-lg font-semibold text-slate-900">{tr.signIn}</h2>

          {state?.error && (
            <Alert variant="destructive" className="mb-4 border-red-200 bg-red-50 text-red-600">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}

          {/* "Şifremi unuttum" — yalnızca geçersiz kimlik hatasında görünür */}
          {showForgot && (
            <div className="mb-4">
              {resetSent ? (
                <p className="flex items-center gap-2 rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-700">
                  <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
                  {tr.forgotSent}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={handleForgot}
                  disabled={resetPending}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 transition-colors hover:text-blue-700 disabled:opacity-60"
                >
                  {resetPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <KeyRound className="h-4 w-4" />
                  )}
                  {resetPending ? tr.forgotSending : tr.forgotBtn}
                </button>
              )}
            </div>
          )}

          <form action={action} className="space-y-4">
            <input type="hidden" name="lang" value={lang} />
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm text-slate-700">
                {tr.email}
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="ad@sirket.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-blue-500"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm text-slate-700">
                {tr.password}
              </Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="••••••••"
                required
                className="border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-blue-500"
              />
            </div>

            <Button
              type="submit"
              disabled={pending}
              className="mt-2 w-full bg-blue-600 font-medium text-white hover:bg-blue-700"
            >
              {pending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {tr.submitting}
                </>
              ) : (
                tr.submit
              )}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">{tr.forgot}</p>
      </div>
    </div>
  );
}
