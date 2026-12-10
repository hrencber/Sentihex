"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert, ShieldCheck, Clock, AlertTriangle } from "lucide-react";
import { quizLabels, type Lang } from "@/lib/quiz";
import { localize, type ScenarioMeta } from "@/lib/scenarios-meta";
import { scenarioComponents } from "@/components/scenarios";
import { RecipientProvider, type Recipient } from "@/components/scenarios/primitives";

type Answer = "PHISHING" | "LEGITIMATE";
type Phase = "question" | "answer" | "tricks";

const QUIZ_DURATION_SEC = 15 * 60; // Quiz için ayrılan toplam süre (15 dk)

function formatClock(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

export default function PhishingQuiz({
  scenarios,
  language,
  attemptNo,
  recipient,
}: {
  scenarios: ScenarioMeta[];
  language: Lang;
  attemptNo: number;
  /** Senaryo e-postalarındaki alıcı: quizi çözen çalışan */
  recipient: Recipient;
}) {
  const router = useRouter();
  const t = quizLabels[language];

  const [started, setStarted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [phase, setPhase] = useState<Phase>("question");
  const [trickIndex, setTrickIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [tabWarn, setTabWarn] = useState(false);
  const [remaining, setRemaining] = useState(QUIZ_DURATION_SEC);

  // Raporlama metrikleri: başlangıç anı, sekme değiştirme sayısı
  const startedAtRef = useRef<Date | null>(null);
  const tabSwitchesRef = useRef(0);
  const submittedRef = useRef(false);
  const warnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Quiz aktifken sekme/pencere değişikliklerini say ve uyar. Tarayıcıda sekme
  // değişimini tamamen engellemek mümkün değildir; bu yüzden sayıp raporlarız
  // ve kullanıcı geri döndüğünde uyarı gösteririz.
  useEffect(() => {
    if (!started) return;
    const onHide = () => {
      if (document.hidden && !submittedRef.current) {
        tabSwitchesRef.current += 1;
      }
    };
    const onBlur = () => {
      if (!submittedRef.current) tabSwitchesRef.current += 1;
    };
    const onFocus = () => {
      if (submittedRef.current) return;
      setTabWarn(true);
      if (warnTimerRef.current) clearTimeout(warnTimerRef.current);
      warnTimerRef.current = setTimeout(() => setTabWarn(false), 4000);
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      if (warnTimerRef.current) clearTimeout(warnTimerRef.current);
    };
  }, [started]);

  const beginQuiz = useCallback(() => {
    startedAtRef.current = new Date();
    setStarted(true);
  }, []);

  // Geri sayım sayacı — quiz başlangıcından itibaren geçen süreye göre hesaplanır
  // (sekme arka plandayken de doğru kalır). 0'a inince durur; otomatik gönderim yok.
  useEffect(() => {
    if (!started) return;
    const tick = () => {
      const start = startedAtRef.current;
      if (!start) return;
      const elapsed = Math.floor((Date.now() - start.getTime()) / 1000);
      setRemaining(Math.max(0, QUIZ_DURATION_SEC - elapsed));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [started]);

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
    submittedRef.current = true;
    const startedAt = startedAtRef.current;
    const durationSec = startedAt
      ? Math.max(0, Math.round((Date.now() - startedAt.getTime()) / 1000))
      : null;
    try {
      const res = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: finalAnswers,
          attemptNo,
          startedAt: startedAt ? startedAt.toISOString() : null,
          durationSec,
          tabSwitches: tabSwitchesRef.current,
        }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
        setSubmitting(false);
        submittedRef.current = false;
        return;
      }
      // Client router cache'i temizle ki /video ve /dashboard güncel durumu çeksin
      router.refresh();
      router.push("/quiz/results");
    } catch {
      setError(language === "EN" ? "An error occurred. Please try again." : "Bir hata oluştu. Tekrar deneyin.");
      setSubmitting(false);
      submittedRef.current = false;
    }
  }

  // ── Başlangıç bildirimi (quiz'e girmeden önce) ──
  if (!started) {
    return (
      <div className="flex min-h-full flex-1 items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
            <Clock className="h-8 w-8 text-blue-600" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">{t.introTitle}</h1>
          <p className="mt-2 text-sm text-slate-500">{t.introBody}</p>
          <div className="mt-6 flex flex-col gap-2">
            <button
              onClick={beginQuiz}
              className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-blue-700"
            >
              {t.introProceed}
            </button>
            <button
              onClick={() => router.push("/dashboard")}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
            >
              {t.introLater}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-full flex-1 flex-col">
      {/* Sekme değişikliği uyarısı */}
      {tabWarn && (
        <div className="fixed inset-x-0 top-3 z-50 mx-auto flex w-fit max-w-[90%] items-center gap-2 rounded-full bg-amber-500 px-4 py-2 text-sm text-white shadow-lg">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          {t.tabWarning}
        </div>
      )}
      {/* Üst ilerleme çubuğu */}
      <div className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur">
        <div className="mx-auto max-w-3xl">
          <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
            <span>{t.questionOf(current + 1, scenarios.length)}</span>
            <span
              className={`inline-flex items-center gap-1 font-medium tabular-nums ${
                remaining === 0
                  ? "text-red-600"
                  : remaining <= 60
                  ? "text-amber-600"
                  : "text-slate-600"
              }`}
              aria-label="quiz timer"
            >
              <Clock className="h-3.5 w-3.5" />
              {formatClock(remaining)}
            </span>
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
        <RecipientProvider value={recipient}>
          <Content lang={language} activeTrick={activeTrick} />
        </RecipientProvider>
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
