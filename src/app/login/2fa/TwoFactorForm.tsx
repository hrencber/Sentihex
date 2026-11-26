"use client";

import { useActionState, useRef, useState } from "react";
import { cancelTwoFactor, verifyTwoFactor } from "@/lib/actions/two-factor";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp";
import { Alert, AlertDescription } from "@/components/ui/alert";
import BrandMark from "@/components/BrandMark";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Loader2,
  Smartphone,
} from "lucide-react";

type Lang = "TR" | "EN";

const text = {
  TR: {
    setupTitle: "İki adımlı doğrulamayı kurun",
    setupIntro: "Hesabınızı korumak için girişlerde telefonunuzdaki doğrulama uygulaması kullanılır. Bu kurulum yalnızca bir kez yapılır.",
    step1: "Telefonunuza Google Authenticator veya Microsoft Authenticator uygulamasını yükleyin.",
    step2: "Uygulamada “+” / “Hesap ekle” seçip aşağıdaki QR kodu okutun.",
    step3: "Uygulamada görünen 6 haneli kodu girin.",
    cantScan: "QR kodu okutamıyor musunuz? Anahtarı elle girin",
    account: "Hesap",
    key: "Anahtar",
    copy: "Kopyala",
    copied: "Kopyalandı",
    verifyTitle: "Doğrulama kodu",
    verifyIntro: "Authenticator uygulamanızdaki 6 haneli kodu girin.",
    codeLabel: "6 haneli kod",
    submitSetup: "Doğrula ve kurulumu tamamla",
    submit: "Doğrula",
    submitting: "Doğrulanıyor...",
    back: "Farklı bir hesapla giriş yap",
    lost: "Telefonunuza erişemiyor musunuz? Yöneticinizden 2FA kaydınızı sıfırlamasını isteyin.",
  },
  EN: {
    setupTitle: "Set up two-step verification",
    setupIntro: "To protect your account, sign-ins use an authenticator app on your phone. You only need to do this once.",
    step1: "Install Google Authenticator or Microsoft Authenticator on your phone.",
    step2: "In the app, tap “+” / “Add account” and scan the QR code below.",
    step3: "Enter the 6-digit code shown in the app.",
    cantScan: "Can't scan the QR code? Enter the key manually",
    account: "Account",
    key: "Key",
    copy: "Copy",
    copied: "Copied",
    verifyTitle: "Verification code",
    verifyIntro: "Enter the 6-digit code from your authenticator app.",
    codeLabel: "6-digit code",
    submitSetup: "Verify and finish setup",
    submit: "Verify",
    submitting: "Verifying...",
    back: "Sign in with a different account",
    lost: "Lost access to your phone? Ask your administrator to reset your 2FA.",
  },
} satisfies Record<Lang, Record<string, string>>;

type Props =
  | { mode: "verify"; lang: Lang }
  | { mode: "setup"; lang: Lang; email: string; qrDataUrl: string; manualKey: string };

export default function TwoFactorForm(props: Props) {
  const { mode, lang } = props;
  const t = text[lang];
  const [state, action, pending] = useActionState(verifyTwoFactor, undefined);
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // Hatalı denemeden sonra alanı temizle (render sırasında state ayarlama — effect gerekmez)
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    if (state?.error) setCode("");
  }

  // Hatalı denemeden sonra kullanıcı yazmaya başlayana kadar kutular kırmızı kalır
  const showInvalid = !!state?.error && code.length === 0;

  // 6 hane tamamlanınca (yazarak, yapıştırarak ya da otomatik doldurmayla) gönder
  function submitWhenComplete() {
    if (!pending) requestAnimationFrame(() => formRef.current?.requestSubmit());
  }

  async function copyKey() {
    if (props.mode !== "setup") return;
    try {
      await navigator.clipboard.writeText(props.manualKey.replace(/\s/g, ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // pano erişimi yoksa kullanıcı anahtarı elle seçebilir
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 via-slate-50 to-blue-100 py-10">
      <div className="mx-4 w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-brand-gradient shadow-lg shadow-blue-500/30">
            <BrandMark className="h-10 w-10 text-white" title="Sentihex" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Sentihex</h1>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
          <h2 className="text-lg font-semibold text-slate-900">
            {mode === "setup" ? t.setupTitle : t.verifyTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-500">{mode === "setup" ? t.setupIntro : t.verifyIntro}</p>

          {props.mode === "setup" && (
            <div className="mt-6 space-y-5">
              <ol className="space-y-3 text-sm text-slate-700">
                {[t.step1, t.step2, t.step3].map((s, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                      {i + 1}
                    </span>
                    <span className="pt-0.5">{s}</span>
                  </li>
                ))}
              </ol>

              <div className="flex justify-center">
                <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element -- data URL, optimize edilecek bir şey yok */}
                  <img
                    src={props.qrDataUrl}
                    alt="Authenticator QR"
                    width={220}
                    height={220}
                    className="h-[220px] w-[220px]"
                  />
                </div>
              </div>

              <details className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                <summary className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                  <Smartphone className="h-4 w-4 text-slate-400" />
                  {t.cantScan}
                </summary>
                <dl className="mt-3 space-y-2">
                  <div>
                    <dt className="text-xs text-slate-400">{t.account}</dt>
                    <dd className="break-all text-slate-800">Sentihex ({props.email})</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-400">{t.key}</dt>
                    <dd className="flex items-center gap-2">
                      <code className="break-all font-mono text-[13px] tracking-wide text-slate-900">
                        {props.manualKey}
                      </code>
                      <button
                        type="button"
                        onClick={copyKey}
                        className="inline-flex flex-shrink-0 items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                        {copied ? t.copied : t.copy}
                      </button>
                    </dd>
                  </div>
                </dl>
              </details>
            </div>
          )}

          {state?.error && (
            <Alert variant="destructive" className="mt-5 border-red-200 bg-red-50 text-red-600">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}

          <form ref={formRef} action={action} className="mt-5 space-y-4">
            <input type="hidden" name="lang" value={lang} />
            <div className="flex justify-center">
              <InputOTP
                id="code"
                name="code"
                maxLength={6}
                pattern={REGEXP_ONLY_DIGITS}
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                value={code}
                onChange={setCode}
                onComplete={submitWhenComplete}
                aria-label={t.codeLabel}
              >
                <InputOTPGroup>
                  {[0, 1, 2].map((i) => (
                    <InputOTPSlot key={i} index={i} invalid={showInvalid} />
                  ))}
                </InputOTPGroup>
                <InputOTPSeparator />
                <InputOTPGroup>
                  {[3, 4, 5].map((i) => (
                    <InputOTPSlot key={i} index={i} invalid={showInvalid} />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>
            <Button
              type="submit"
              disabled={pending || code.length !== 6}
              className="w-full bg-blue-600 font-medium text-white hover:bg-blue-700"
            >
              {pending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t.submitting}
                </>
              ) : mode === "setup" ? (
                t.submitSetup
              ) : (
                t.submit
              )}
            </Button>
          </form>

          <form action={cancelTwoFactor} className="mt-4 text-center">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 text-sm text-slate-500 transition-colors hover:text-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              {t.back}
            </button>
          </form>
        </div>

        {mode === "verify" && <p className="mt-6 text-center text-xs text-slate-500">{t.lost}</p>}
      </div>
    </div>
  );
}
