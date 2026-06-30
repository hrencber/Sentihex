"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { quizLabels, type Lang } from "@/lib/quiz";
import { localize, type ScenarioMeta } from "@/lib/scenarios-meta";
import { scenarioComponents } from "@/components/scenarios";

type Answer = "PHISHING" | "LEGITIMATE";
type Phase = "question" | "answer" | "tricks";

export default function PhishingQuiz({
  scenarios,
  language,
  attemptNo,
}: {
  scenarios: ScenarioMeta[];
  language: Lang;
  attemptNo: number;
}) {
  const router = useRouter();
  const t = quizLabels[language];

  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [phase, setPhase] = useState<Phase>("question");
  const [trickIndex, setTrickIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const scenario = scenarios[current];
  const isLast = current === scenarios.length - 1;
  const selected = answers[scenario.id];
  const answeredCorrectly = selected === scenario.correctAnswer;

  const Content = scenarioComponents[scenario.id];
  const activeTrick = phase === "tricks" ? trickIndex : -1;

  function pickAnswer(answer: Answer) {
    if (selected) return;
    setAnswers((prev) => ({ ...prev, [scenario.id]: answer }));
    setPhase("answer");
  }

  function openTricks() {
    setTrickIndex(0);
    setPhase("tricks");
  }

  function nextTrick() {
    if (trickIndex < scenario.trickCount - 1) {
      setTrickIndex((i) => i + 1);
    } else {
      setPhase("answer");
    }
  }

  async function advance() {
    if (isLast) {
      await submit(answers);
    } else {
      setCurrent((c) => c + 1);
      setPhase("question");
      setTrickIndex(0);
    }
  }

  async function submit(finalAnswers: Record<string, Answer>) {
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: finalAnswers, attemptNo }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
        setSubmitting(false);
        return;
      }
      // Client router cache'i temizle ki /video ve /dashboard güncel durumu çeksin
      router.refresh();
      router.push("/quiz/results");
    } catch {
      setError(language === "EN" ? "An error occurred. Please try again." : "Bir hata oluştu. Tekrar deneyin.");
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-full flex-1 flex-col">
      {/* Üst ilerleme çubuğu */}
      <div className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur">
        <div className="mx-auto max-w-3xl">
          <div className="mb-1.5 flex justify-between text-xs text-slate-500">
            <span>{t.questionOf(current + 1, scenarios.length)}</span>
            {selected && (
              <span className={answeredCorrectly ? "font-medium text-green-600" : "font-medium text-red-600"}>
                {answeredCorrectly ? t.correct : t.incorrect}
              </span>
            )}
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-300"
              style={{ width: `${((current + 1) / scenarios.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Başlık / sonuç metni */}
      <div className="mx-auto max-w-2xl px-4 pt-8 text-center">
        {phase === "question" ? (
          <>
            <h1 className="text-2xl font-normal text-slate-900 sm:text-3xl">
              {localize(scenario.title, language)}
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm text-slate-500">
              {localize(scenario.hint, language)}
            </p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-normal text-slate-900 sm:text-3xl">
              <span className={answeredCorrectly ? "font-medium text-green-600" : "font-medium text-red-600"}>
                {answeredCorrectly ? t.correct : t.incorrect}
              </span>{" "}
              {localize(scenario.resultTitle, language)}
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm text-slate-500">
              {localize(scenario.explanation, language)}
            </p>
          </>
        )}
      </div>

      {/* Senaryo içeriği (HTML) — tooltip'ler için overflow görünür */}
      <div className="mx-auto max-w-3xl px-4 py-8">
        <Content lang={language} activeTrick={activeTrick} />
      </div>

      {/* Alt kontrol çubuğu (içerik sütununda, alta yapışık) */}
      <div className="sticky bottom-0 z-20 mt-auto border-t border-slate-200 bg-white/95 shadow-[0_-2px_12px_rgba(0,0,0,0.06)] backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-center gap-3 px-4 py-4">
          {phase === "question" && (
            <>
              <span className="mr-1 hidden text-sm text-slate-600 sm:inline">
                {language === "TR" ? "Bu mesaj:" : "This message is:"}
              </span>


              <button
                onClick={() => pickAnswer("PHISHING")}
                className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
              >
                <ShieldAlert className="h-4 w-4" />
                {t.phishing}
              </button>
              <button
                onClick={() => pickAnswer("LEGITIMATE")}
                className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
              >
                <ShieldCheck className="h-4 w-4" />
                {t.legitimate}
              </button>
            </>
          )}

          {phase === "answer" && (
            <>
              {scenario.trickCount > 0 && (
                <button
                  onClick={openTricks}
                  className="rounded-full border border-blue-600 px-6 py-2.5 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-50"
                >
                  {t.showMe}
                </button>
              )}
              <button
                onClick={advance}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-full bg-green-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-green-700 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isLast ? t.finish : t.nextQuestion}
              </button>
            </>
          )}

          {phase === "tricks" && (
            <>
              <span className="text-sm text-slate-500">
                {trickIndex + 1} / {scenario.trickCount}
              </span>
              <button
                onClick={nextTrick}
                className="rounded-full bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
              >
                {t.next}
              </button>
            </>
          )}
        </div>
        {error && <p className="pb-3 text-center text-sm text-red-500">{error}</p>}
      </div>
    </div>
  );
}
