"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { resetPassword, validateResetToken } from "@/lib/actions/reset-password";
import { Loader2, CheckCircle2, AlertCircle, Lock, Eye, EyeOff } from "lucide-react";

const LABELS = {
  TR: {
    title: "Yeni Şifre Belirleyin",
    tokenInvalid: "Geçersiz veya süresi dolmuş sıfırlama bağlantısı.",
    tokenChecking: "Bağlantı doğrulanıyor...",
    password: "Yeni şifre",
    confirm: "Yeni şifre (tekrar)",
    submit: "Şifreyi Sıfırla",
    hint: "En az 8 karakter, en az bir rakam ve bir özel karakter içermeli.",
    success: "Şifreniz başarıyla sıfırlandı. Giriş sayfasına yönlendiriliyorsunuz...",
    redirecting: "Yönlendiriliyor...",
  },
  EN: {
    title: "Set New Password",
    tokenInvalid: "Invalid or expired reset link.",
    tokenChecking: "Verifying link...",
    password: "New password",
    confirm: "Confirm new password",
    submit: "Reset Password",
    hint: "At least 8 characters, including one number and one special character.",
    success: "Your password has been reset. Redirecting to login...",
    redirecting: "Redirecting...",
  },
};

function getLang(searchParams: URLSearchParams): "TR" | "EN" {
  return searchParams.get("lang") === "EN" ? "EN" : "TR";
}

function ResetPasswordFormInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const formLang = getLang(searchParams);
  const L = LABELS[formLang];
  const formRef = useRef<HTMLFormElement>(null);

  const [validating, setValidating] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    async function check() {
      if (!token) {
        setValidating(false);
        setTokenValid(false);
        return;
      }
      const valid = await validateResetToken(token);
      setTokenValid(valid);
      setValidating(false);
    }
    check();
  }, [token]);

  const [state, action, pending] = useActionState(resetPassword, undefined);

  useEffect(() => {
    if (state?.success && formRef.current) {
      formRef.current.reset();
    }
  }, [state?.success]);

  if (validating) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        {L.tokenChecking}
      </div>
    );
  }

  if (!token || !tokenValid) {
    return (
      <div className="py-8 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-red-400" />
        <p className="mt-4 text-sm text-red-600">{L.tokenInvalid}</p>
      </div>
    );
  }

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 pr-10 text-sm text-slate-900 outline-none transition-colors focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20";

  return (
    <form ref={formRef} action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="lang" value={formLang} />

      <h2 className="text-center text-lg font-semibold text-slate-800">{L.title}</h2>

      <div className="relative">
        <input
          name="password"
          type={showPassword ? "text" : "password"}
          placeholder={L.password}
          required
          minLength={8}
          className={inputCls}
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
        >
          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>

      <div className="relative">
        <input
          name="confirm"
          type={showConfirm ? "text" : "password"}
          placeholder={L.confirm}
          required
          minLength={8}
          className={inputCls}
        />
        <button
          type="button"
          onClick={() => setShowConfirm(!showConfirm)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
        >
          {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>

      <p className="text-xs text-slate-400">{L.hint}</p>

      {state?.error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
          <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
          {state.error}
        </div>
      )}

      {state?.success && (
        <div className="flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-xs text-green-600">
          <CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0" />
          {L.success}
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
        {pending ? L.redirecting : L.submit}
      </button>
    </form>
  );
}

export default function ResetPasswordForm() {
  return <ResetPasswordFormInner />;
}
