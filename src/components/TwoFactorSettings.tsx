"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { toast } from "sonner";
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Smartphone,
} from "lucide-react";
import {
  beginTotpEnrollment,
  cancelTotpEnrollment,
  confirmTotpEnrollment,
  disableTotp,
} from "@/lib/actions/two-factor";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp";

type Lang = "TR" | "EN";

const text = {
  TR: {
    title: "İki adımlı doğrulama (2FA)",
    sub: "Girişte şifrenize ek olarak telefonunuzdaki doğrulama uygulamasının kodu istenir.",
    mandatory: "Yönetici hesapları için zorunludur — kaldırırsanız bir sonraki girişte yeniden kurmanız istenir.",
    on: "Aktif",
    off: "Kapalı",
    since: "Eklenme:",
    offInfo: "Hesabınızı daha güvenli hale getirmek için Google Authenticator veya Microsoft Authenticator ekleyebilirsiniz.",
    add: "Authenticator ekle",
    renew: "Yenile (yeni telefon)",
    remove: "Kaldır",
    cancel: "Vazgeç",
    currentTitleRenew: "Önce kimliğinizi doğrulayın",
    currentTitleRemove: "Kaldırmak için onaylayın",
    currentHint: "Şu an kullandığınız authenticator uygulamasındaki 6 haneli kodu girin.",
    continue: "Devam",
    confirmRemove: "2FA'yı kaldır",
    setupTitle: "Yeni hesabı ekleyin",
    step1: "Telefonunuzda Google Authenticator veya Microsoft Authenticator'ı açın.",
    step2: "“+” / “Hesap ekle” seçip QR kodu okutun.",
    step3: "Uygulamada görünen 6 haneli kodu girin.",
    renewNote: "Doğrulayana kadar eski uygulamanız çalışmaya devam eder. Sonrasında eski kaydı uygulamadan silebilirsiniz.",
    cantScan: "QR kodu okutamıyor musunuz? Anahtarı elle girin",
    key: "Anahtar",
    copy: "Kopyala",
    copied: "Kopyalandı",
    verify: "Doğrula ve etkinleştir",
    codeLabel: "6 haneli kod",
    addedToast: "İki adımlı doğrulama etkinleştirildi.",
    renewedToast: "Authenticator yenilendi. Artık yeni uygulamadaki kodları kullanın.",
    removedToast: "İki adımlı doğrulama kaldırıldı.",
  },
  EN: {
    title: "Two-step verification (2FA)",
    sub: "In addition to your password, sign-in asks for a code from the authenticator app on your phone.",
    mandatory: "Required for administrator accounts — if you remove it, you'll be asked to set it up again at your next sign-in.",
    on: "On",
    off: "Off",
    since: "Added:",
    offInfo: "Add Google Authenticator or Microsoft Authenticator to make your account more secure.",
    add: "Add authenticator",
    renew: "Renew (new phone)",
    remove: "Remove",
    cancel: "Cancel",
    currentTitleRenew: "First, verify it's you",
    currentTitleRemove: "Confirm removal",
    currentHint: "Enter the 6-digit code from the authenticator app you currently use.",
    continue: "Continue",
    confirmRemove: "Remove 2FA",
    setupTitle: "Add the new account",
    step1: "Open Google Authenticator or Microsoft Authenticator on your phone.",
    step2: "Tap “+” / “Add account” and scan the QR code.",
    step3: "Enter the 6-digit code shown in the app.",
    renewNote: "Your old app keeps working until you verify. Afterwards you can delete the old entry from the app.",
    cantScan: "Can't scan the QR code? Enter the key manually",
    key: "Key",
    copy: "Copy",
    copied: "Copied",
    verify: "Verify and turn on",
    codeLabel: "6-digit code",
    addedToast: "Two-step verification turned on.",
    renewedToast: "Authenticator renewed. Use the codes from the new app from now on.",
    removedToast: "Two-step verification removed.",
  },
} satisfies Record<Lang, Record<string, string>>;

type Mode =
  | { kind: "idle" }
  | { kind: "current"; purpose: "renew" | "remove" }
  | { kind: "setup"; qrDataUrl: string; manualKey: string; renewing: boolean };

function CodeInput({
  value,
  onChange,
  onComplete,
  invalid,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete: (value: string) => void;
  invalid: boolean;
  label: string;
}) {
  return (
    <InputOTP
      maxLength={6}
      pattern={REGEXP_ONLY_DIGITS}
      inputMode="numeric"
      autoComplete="one-time-code"
      autoFocus
      value={value}
      onChange={onChange}
      onComplete={onComplete}
      aria-label={label}
    >
      <InputOTPGroup>
        {[0, 1, 2].map((i) => (
          <InputOTPSlot key={i} index={i} invalid={invalid} />
        ))}
      </InputOTPGroup>
      <InputOTPSeparator />
      <InputOTPGroup>
        {[3, 4, 5].map((i) => (
          <InputOTPSlot key={i} index={i} invalid={invalid} />
        ))}
      </InputOTPGroup>
    </InputOTP>
  );
}

export default function TwoFactorSettings({
  enabled,
  enabledAt,
  mandatory,
  lang,
}: {
  enabled: boolean;
  enabledAt: string | null;
  mandatory: boolean;
  lang: Lang;
}) {
  const t = text[lang];
  const router = useRouter();
  const [mode, setMode] = useState<Mode>({ kind: "idle" });
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  function reset() {
    setMode({ kind: "idle" });
    setCode("");
    setError(null);
  }

  function fail(msg: string) {
    setError(msg);
    setCode("");
  }

  function startAdd() {
    setError(null);
    start(async () => {
      const res = await beginTotpEnrollment();
      if (res.error || !res.qrDataUrl || !res.manualKey) return fail(res.error ?? "");
      setCode("");
      setMode({ kind: "setup", qrDataUrl: res.qrDataUrl, manualKey: res.manualKey, renewing: false });
    });
  }

  function submitCurrent(value = code) {
    if (mode.kind !== "current" || value.length !== 6 || pending) return;
    const purpose = mode.purpose;
    setError(null);
    start(async () => {
      if (purpose === "remove") {
        const res = await disableTotp(value);
        if (res.error) return fail(res.error);
        toast.success(t.removedToast);
        reset();
        router.refresh();
      } else {
        const res = await beginTotpEnrollment(value);
        if (res.error || !res.qrDataUrl || !res.manualKey) return fail(res.error ?? "");
        setCode("");
        setMode({ kind: "setup", qrDataUrl: res.qrDataUrl, manualKey: res.manualKey, renewing: true });
      }
    });
  }

  function submitNew(value = code) {
    if (mode.kind !== "setup" || value.length !== 6 || pending) return;
    const renewing = mode.renewing;
    setError(null);
    start(async () => {
      const res = await confirmTotpEnrollment(value);
      if (res.error) return fail(res.error);
      toast.success(renewing ? t.renewedToast : t.addedToast);
      reset();
      router.refresh();
    });
  }

  function cancel() {
    const hadPendingSecret = mode.kind === "setup";
    reset();
    if (hadPendingSecret) start(async () => void (await cancelTotpEnrollment()));
  }

  async function copyKey() {
    if (mode.kind !== "setup") return;
    try {
      await navigator.clipboard.writeText(mode.manualKey.replace(/\s/g, ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // pano erişimi yoksa kullanıcı anahtarı elle seçebilir
    }
  }

  const sinceText =
    enabled && enabledAt
      ? `${t.since} ${new Date(enabledAt).toLocaleDateString(lang === "EN" ? "en-GB" : "tr-TR", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })}`
      : null;

  const btnPrimary =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60";
  const btnSecondary =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60";
  const btnDanger =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60";

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden mb-6">
      <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100">
          <ShieldCheck className="h-5 w-5 text-blue-600" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900">{t.title}</p>
          <p className="text-xs text-slate-500">{t.sub}</p>
        </div>
        <span
          className={`flex-shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
            enabled ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"
          }`}
        >
          {enabled ? t.on : t.off}
        </span>
      </div>

      <div className="space-y-4 px-6 py-5">
        {mandatory && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{t.mandatory}</p>}

        {error && (
          <div className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
            <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
            {error}
          </div>
        )}

        {mode.kind === "idle" &&
          (enabled ? (
            <div className="space-y-3">
              {sinceText && <p className="text-sm text-slate-600">{sinceText}</p>}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={btnSecondary}
                  disabled={pending}
                  onClick={() => {
                    setError(null);
                    setMode({ kind: "current", purpose: "renew" });
                  }}
                >
                  <RefreshCw className="h-4 w-4" />
                  {t.renew}
                </button>
                <button
                  type="button"
                  className={btnDanger}
                  disabled={pending}
                  onClick={() => {
                    setError(null);
                    setMode({ kind: "current", purpose: "remove" });
                  }}
                >
                  <ShieldOff className="h-4 w-4" />
                  {t.remove}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">{t.offInfo}</p>
              <button type="button" className={btnPrimary} disabled={pending} onClick={startAdd}>
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Smartphone className="h-4 w-4" />}
                {t.add}
              </button>
            </div>
          ))}

        {mode.kind === "current" && (
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-slate-900">
                {mode.purpose === "renew" ? t.currentTitleRenew : t.currentTitleRemove}
              </p>
              <p className="text-xs text-slate-500">{t.currentHint}</p>
            </div>
            <CodeInput
              value={code}
              onChange={setCode}
              onComplete={(v) => submitCurrent(v)}
              invalid={!!error && code.length === 0}
              label={t.codeLabel}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={mode.purpose === "remove" ? btnDanger : btnPrimary}
                disabled={pending || code.length !== 6}
                onClick={() => submitCurrent()}
              >
                {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode.purpose === "remove" ? t.confirmRemove : t.continue}
              </button>
              <button type="button" className={btnSecondary} disabled={pending} onClick={cancel}>
                {t.cancel}
              </button>
            </div>
          </div>
        )}

        {mode.kind === "setup" && (
          <div className="space-y-4">
            <p className="text-sm font-medium text-slate-900">{t.setupTitle}</p>
            <ol className="space-y-2 text-sm text-slate-700">
              {[t.step1, t.step2, t.step3].map((s, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{s}</span>
                </li>
              ))}
            </ol>
            {mode.renewing && <p className="text-xs text-slate-500">{t.renewNote}</p>}

            <div className="flex justify-center sm:justify-start">
              <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element -- data URL, optimize edilecek bir şey yok */}
                <img src={mode.qrDataUrl} alt="Authenticator QR" width={200} height={200} className="h-[200px] w-[200px]" />
              </div>
            </div>

            <details className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
              <summary className="cursor-pointer font-medium text-slate-700">{t.cantScan}</summary>
              <div className="mt-3">
                <p className="text-xs text-slate-400">{t.key}</p>
                <div className="flex items-center gap-2">
                  <code className="break-all font-mono text-[13px] tracking-wide text-slate-900">{mode.manualKey}</code>
                  <button
                    type="button"
                    onClick={copyKey}
                    className="inline-flex flex-shrink-0 items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? t.copied : t.copy}
                  </button>
                </div>
              </div>
            </details>

            <CodeInput
              value={code}
              onChange={setCode}
              onComplete={(v) => submitNew(v)}
              invalid={!!error && code.length === 0}
              label={t.codeLabel}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={btnPrimary}
                disabled={pending || code.length !== 6}
                onClick={() => submitNew()}
              >
                {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t.verify}
              </button>
              <button type="button" className={btnSecondary} disabled={pending} onClick={cancel}>
                {t.cancel}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
