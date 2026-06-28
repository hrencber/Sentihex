"use client";

import { useState } from "react";
import { Mail, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

const LABELS = {
  TR: {
    confirm: (n: number) => `${n} kişiye hatırlatma maili gönderilecek. Devam?`,
    send: (n: number) => `Tamamlamayanlara Mail Gönder (${n})`,
    sending: "Gönderiliyor…",
    error: "Bir hata oluştu.",
  },
  EN: {
    confirm: (n: number) => `A reminder email will be sent to ${n} people. Continue?`,
    send: (n: number) => `Send Reminder to Incomplete (${n})`,
    sending: "Sending…",
    error: "An error occurred.",
  },
} as const;

export default function SendReminderButton({
  incompleteCount,
  lang = "TR",
}: {
  incompleteCount: number;
  lang?: "TR" | "EN";
}) {
  const L = LABELS[lang];
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  async function send() {
    if (!confirm(L.confirm(incompleteCount))) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/send-reminder", { method: "POST" });
      const data = await res.json();
      setResult({ ok: res.ok && !data.error, message: data.message || data.error });
    } catch {
      setResult({ ok: false, message: L.error });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        onClick={send}
        disabled={loading || incompleteCount === 0}
        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
        {loading ? L.sending : L.send(incompleteCount)}
      </button>
      {result && (
        <div
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm ${
            result.ok
              ? "bg-green-50 text-green-700 border border-green-200"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {result.ok ? (
            <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
          )}
          {result.message}
        </div>
      )}
    </div>
  );
}
