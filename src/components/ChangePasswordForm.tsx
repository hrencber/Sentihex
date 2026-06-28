"use client";

import { useActionState, useEffect, useRef } from "react";
import { changePassword } from "@/lib/actions/auth";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";

type Labels = {
  current: string;
  next: string;
  confirm: string;
  submit: string;
  success: string;
};

export default function ChangePasswordForm({
  labels,
  compact = false,
  lang = "TR",
}: {
  labels: Labels;
  compact?: boolean;
  lang?: "TR" | "EN";
}) {
  const [state, action, pending] = useActionState(changePassword, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const hint =
    lang === "EN"
      ? "At least 8 characters, including one number and one special character."
      : "En az 8 karakter; en az bir rakam ve bir özel karakter içermeli.";

  useEffect(() => {
    if (state?.success) formRef.current?.reset();
  }, [state?.success]);

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20";

  return (
    <form ref={formRef} action={action} className={compact ? "space-y-2.5" : "space-y-3"}>
      <input type="hidden" name="lang" value={lang} />
      <input name="current" type="password" placeholder={labels.current} required className={inputCls} />
      <input name="next" type="password" placeholder={labels.next} required minLength={8} className={inputCls} />
      <input name="confirm" type="password" placeholder={labels.confirm} required minLength={8} className={inputCls} />
      <p className="text-xs text-slate-400">{hint}</p>

      {state?.error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
          <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
          {state.error}
        </div>
      )}
      {state?.success && (
        <div className="flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-xs text-green-600">
          <CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0" />
          {labels.success}
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {labels.submit}
      </button>
    </form>
  );
}
