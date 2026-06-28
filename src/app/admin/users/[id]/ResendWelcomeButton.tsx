"use client";

import { useState, useTransition } from "react";
import { Mail, Loader2, Check } from "lucide-react";
import { resendWelcomeEmail } from "../actions";

const L = {
  TR: {
    label: "Hoş geldin mailini gönder",
    confirm:
      "Bu kullanıcıya YENİ bir geçici şifre oluşturulup hoş geldin maili gönderilecek. (Eski şifresi geçersiz olur.) Devam?",
    sent: "Gönderildi",
  },
  EN: {
    label: "Send welcome email",
    confirm:
      "A NEW temporary password will be generated and a welcome email sent to this user. (The old password becomes invalid.) Continue?",
    sent: "Sent",
  },
} as const;

export default function ResendWelcomeButton({
  userId,
  lang = "TR",
}: {
  userId: string;
  lang?: "TR" | "EN";
}) {
  const t = L[lang];
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);

  function handle() {
    if (!confirm(t.confirm)) return;
    start(async () => {
      const res = await resendWelcomeEmail(userId);
      if (res?.error) {
        alert(res.error);
        return;
      }
      setDone(true);
      setTimeout(() => setDone(false), 4000);
    });
  }

  return (
    <button
      onClick={handle}
      disabled={pending || done}
      className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : done ? (
        <Check className="h-4 w-4 text-green-600" />
      ) : (
        <Mail className="h-4 w-4" />
      )}
      {done ? t.sent : t.label}
    </button>
  );
}
