import { type Answer } from "@/lib/scenarios-meta";
import { buildScenarioEditItems, getQuizSettings } from "@/lib/phishing-quiz";
import { QuizScenarioEditor } from "@/app/admin/trainings/phishing-awareness/PhishingEditors";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/authorization";
import { getT } from "@/lib/i18n";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AiScenarioGenerator from "./AiScenarioGenerator";

// Phishing Farkındalık eğitiminin quiz senaryoları (Quiz Senaryoları > Phishing Awareness)
export default async function AdminPhishingQuizPage() {
  const session = await requireAdmin();
  const t = getT(session.language);
  const isEN = session.language === "EN";

  // Admin'in düzenlediği metinler ve kapatılan senaryolar (Eğitimler > Phishing Awareness)
  const quiz = await getQuizSettings();
  const scenarios = quiz.all;
  const disabledIds = new Set(quiz.config.disabled ?? []);

  // Tüm denemelerin cevaplarından senaryo bazlı başarı oranını hesapla
  const attempts = await prisma.phishingAttempt.findMany({ select: { answers: true } });
  const stat: Record<string, { answered: number; correct: number }> = {};
  for (const s of scenarios) stat[s.id] = { answered: 0, correct: 0 };

  for (const a of attempts) {
    let parsed: Record<string, Answer> | null = null;
    try {
      parsed = JSON.parse(a.answers) as Record<string, Answer>;
    } catch {
      continue;
    }
    for (const s of scenarios) {
      const v = parsed[s.id];
      if (v === "PHISHING" || v === "LEGITIMATE") {
        stat[s.id].answered++;
        if (v === s.correctAnswer) stat[s.id].correct++;
      }
    }
  }

  function rate(id: string): number | null {
    const st = stat[id];
    return st.answered > 0 ? Math.round((st.correct / st.answered) * 100) : null;
  }

  // En çok yanılınan senaryo (en düşük başarı oranı, en az 1 yanıt)
  let hardestId: string | null = null;
  let hardestRate = 101;
  for (const s of scenarios) {
    const r = rate(s.id);
    if (r !== null && r < hardestRate) {
      hardestRate = r;
      hardestId = s.id;
    }
  }

  return (
    <div className="p-8">
      <Link
        href="/admin/quiz"
        className="mb-4 inline-flex items-center gap-2 text-sm text-slate-500 transition-colors hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.adminQuizTitle}
      </Link>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Phishing Awareness</h1>
        <p className="mt-1 text-slate-500">
          {t.adminQuizSub(scenarios.length)} (
          <code className="rounded bg-slate-100 px-1 text-slate-700">src/components/scenarios</code>).
        </p>
      </div>

      <AiScenarioGenerator lang={isEN ? "EN" : "TR"} />

      {/* Senaryo düzenleme — Eğitimler > Phishing Awareness ile aynı ayarlar (yalnızca kurucu) */}
      {session.role === "FOUNDER" && (
        <section className="mb-8">
          <h2 className="text-sm font-semibold text-slate-900">{isEN ? "Edit scenarios" : "Senaryoları düzenle"}</h2>
          <p className="mb-3 text-xs text-slate-500">
            {isEN
              ? `${quiz.active.length} of ${quiz.all.length} scenarios are asked. Open a scenario to edit its texts or turn it off.`
              : `${quiz.all.length} senaryodan ${quiz.active.length} tanesi soruluyor. Metinlerini düzenlemek ya da kapatmak için bir senaryoyu açın.`}
          </p>
          <QuizScenarioEditor ui={isEN ? "EN" : "TR"} items={buildScenarioEditItems(quiz)} />
        </section>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        {scenarios.map((s, idx) => {
          const r = rate(s.id);
          const responses = stat[s.id].answered;
          const barColor =
            r === null ? "bg-slate-300" : r >= 80 ? "bg-green-500" : r >= 50 ? "bg-amber-500" : "bg-red-500";
          const rateColor =
            r === null ? "text-slate-400" : r >= 80 ? "text-green-600" : r >= 50 ? "text-amber-600" : "text-red-600";
          const isHardest = s.id === hardestId && responses > 0;

          return (
            <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="mb-1 text-xs text-slate-500">
                    {isEN ? "Scenario" : "Senaryo"} {idx + 1} •{" "}
                    {s.kind === "email" ? t.adminQuizEmail : t.adminQuizSms} •{" "}
                    {t.adminQuizTrick(s.trickCount)}
                  </p>
                  <p className="text-sm font-medium text-slate-900">
                    {s.title.TR}
                    {disabledIds.has(s.id) && (
                      <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {isEN ? "Off" : "Kapalı"}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500">{s.title.EN}</p>
                </div>
                <span
                  className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs ${
                    s.correctAnswer === "PHISHING"
                      ? "bg-red-100 text-red-700"
                      : "bg-green-100 text-green-700"
                  }`}
                >
                  {s.correctAnswer === "PHISHING" ? "Phishing" : t.adminQuizSafe}
                </span>
              </div>

              {/* Başarı oranı */}
              <div className="mt-3 border-t border-slate-100 pt-3">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-slate-500">{t.adminQuizSuccessRate}</span>
                  {r === null ? (
                    <span className="text-slate-400">{t.adminQuizNoData}</span>
                  ) : (
                    <span className="text-slate-500">
                      <span className={`font-semibold ${rateColor}`}>%{r}</span>{" "}
                      • {t.adminQuizResponses(responses)}
                    </span>
                  )}
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${barColor}`}
                    style={{ width: `${r ?? 0}%` }}
                  />
                </div>
                {isHardest && (
                  <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-600">
                    ⚠️ {t.adminQuizHardest}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
