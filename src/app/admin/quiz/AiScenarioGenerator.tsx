"use client";

import { useState } from "react";
import { Sparkles, Loader2, Mail, MessageSquare, ChevronDown } from "lucide-react";

type GenScenario = {
  titleTR: string;
  titleEN: string;
  channel: "email" | "sms";
  correctAnswer: "PHISHING" | "LEGITIMATE";
  senderTR: string;
  bodyTR: string;
  bodyEN: string;
  redFlagsTR: string[];
  explanationTR: string;
  explanationEN: string;
};

const T = {
  TR: {
    title: "AI ile Senaryo Üret",
    sub: "Claude ile departmana özel yeni phishing senaryoları taslağı oluştur",
    department: "Departman / bağlam",
    deptPlaceholder: "örn. Muhasebe, İK, Satış…",
    count: "Adet",
    channel: "Kanal",
    chAny: "Karışık",
    chEmail: "E-posta",
    chSms: "SMS",
    generate: "Üret",
    generating: "Üretiliyor… (~30 sn)",
    noKey: "ANTHROPIC_API_KEY tanımlı değil — .env dosyasına ekleyin.",
    redFlags: "İpuçları",
    sender: "Gönderen",
    safe: "Güvenli",
    note: "Bu taslaklar incelemen içindir; quize eklemek için kod tarafında senaryo bileşeni oluşturulmalıdır.",
  },
  EN: {
    title: "Generate Scenarios with AI",
    sub: "Draft new department-specific phishing scenarios with Claude",
    department: "Department / context",
    deptPlaceholder: "e.g. Finance, HR, Sales…",
    count: "Count",
    channel: "Channel",
    chAny: "Mixed",
    chEmail: "Email",
    chSms: "SMS",
    generate: "Generate",
    generating: "Generating… (~30s)",
    noKey: "ANTHROPIC_API_KEY is not set — add it to .env.",
    redFlags: "Red flags",
    sender: "Sender",
    safe: "Legitimate",
    note: "These drafts are for review; adding to the quiz requires creating a scenario component in code.",
  },
} as const;

export default function AiScenarioGenerator({ lang = "TR" }: { lang?: "TR" | "EN" }) {
  const t = T[lang];
  const [open, setOpen] = useState(false);
  const [department, setDepartment] = useState("");
  const [count, setCount] = useState(3);
  const [channel, setChannel] = useState<"any" | "email" | "sms">("any");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<GenScenario[]>([]);

  async function generate() {
    setLoading(true);
    setError(null);
    setResults([]);
    try {
      const res = await fetch("/api/admin/generate-scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ department, count, channel }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Hata");
        return;
      }
      setResults(data.scenarios ?? []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mb-6 rounded-xl border border-violet-200 bg-violet-50/50 shadow-sm">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 px-5 py-4 text-left"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600">
          <Sparkles className="h-5 w-5 text-white" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-slate-900">{t.title}</p>
          <p className="text-xs text-slate-500">{t.sub}</p>
        </div>
        <ChevronDown className={`h-5 w-5 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="border-t border-violet-200 px-5 py-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[180px]">
              <label className="mb-1 block text-xs font-medium text-slate-600">{t.department}</label>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder={t.deptPlaceholder}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">{t.count}</label>
              <select
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-violet-500"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">{t.channel}</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as "any" | "email" | "sms")}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-violet-500"
              >
                <option value="any">{t.chAny}</option>
                <option value="email">{t.chEmail}</option>
                <option value="sms">{t.chSms}</option>
              </select>
            </div>
            <button
              onClick={generate}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-violet-700 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {loading ? t.generating : t.generate}
            </button>
          </div>

          {error && (
            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
          )}

          {results.length > 0 && (
            <div className="mt-4 space-y-3">
              {results.map((s, i) => (
                <div key={i} className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="mb-2 flex items-center gap-2">
                    {s.channel === "email" ? (
                      <Mail className="h-4 w-4 text-slate-400" />
                    ) : (
                      <MessageSquare className="h-4 w-4 text-slate-400" />
                    )}
                    <span className="text-sm font-medium text-slate-900">{lang === "EN" ? s.titleEN : s.titleTR}</span>
                    <span
                      className={`ml-auto rounded-full px-2.5 py-1 text-xs ${
                        s.correctAnswer === "PHISHING" ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
                      }`}
                    >
                      {s.correctAnswer === "PHISHING" ? "Phishing" : t.safe}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    <span className="font-medium">{t.sender}:</span> {s.senderTR}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                    {lang === "EN" ? s.bodyEN : s.bodyTR}
                  </p>
                  {s.redFlagsTR.length > 0 && (
                    <div className="mt-2">
                      <p className="text-xs font-medium text-slate-600">{t.redFlags}:</p>
                      <ul className="ml-4 list-disc text-xs text-slate-500">
                        {s.redFlagsTR.map((f, j) => (
                          <li key={j}>{f}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <p className="mt-2 text-xs italic text-slate-500">
                    {lang === "EN" ? s.explanationEN : s.explanationTR}
                  </p>
                </div>
              ))}
              <p className="text-xs text-slate-400">{t.note}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
