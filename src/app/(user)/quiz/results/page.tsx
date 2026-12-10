import { redirect } from "next/navigation";
import Link from "next/link";
import { getFreshSession } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Trophy, XCircle, RefreshCw, ArrowRight, CheckCircle2 } from "lucide-react";
import { passThreshold, type Lang } from "@/lib/quiz";
import { getT } from "@/lib/i18n";
import { localize } from "@/lib/scenarios-meta";
import { getQuizSettings } from "@/lib/phishing-quiz";
import ConfettiEffect from "@/components/ConfettiEffect";
import CertificateButton from "@/components/CertificateButton";

export default async function QuizResultsPage() {
  const session = await getFreshSession();
  if (!session) redirect("/login");

  const t = getT(session.language);
  const lang: Lang = session.language === "EN" ? "EN" : "TR";

  const attempt = await prisma.phishingAttempt.findFirst({
    where: { userId: session.userId },
    orderBy: { completedAt: "desc" },
  });

  if (!attempt) redirect("/dashboard");

  const { passed, correct, total } = attempt;
  const quiz = await getQuizSettings();
  const threshold = passThreshold(total, quiz.passRatio);

  let userAnswers: Record<string, "PHISHING" | "LEGITIMATE"> = {};
  try {
    userAnswers = JSON.parse(attempt.answers);
  } catch {}
  // Bu denemede sorulan senaryolar (ayarlar sonradan değişse de doğru liste gösterilir)
  const review = quiz.all.filter((s) => s.id in userAnswers).map((s) => {
    const given = userAnswers[s.id];
    return {
      id: s.id,
      title: localize(s.title, lang),
      given,
      correctAnswer: s.correctAnswer,
      isCorrect: given === s.correctAnswer,
      resultTitle: localize(s.resultTitle, lang),
      explanation: localize(s.explanation, lang),
    };
  });
  const wrongCount = review.filter((r) => !r.isCorrect).length;
  const L =
    lang === "EN"
      ? {
          wrongSummary: (n: number) => (n === 0 ? "You answered every question correctly." : `You got ${n} question${n === 1 ? "" : "s"} wrong — see why below.`),
          yours: "Your answer",
          correct: "Correct answer",
          why: "Why?",
        }
      : {
          wrongSummary: (n: number) => (n === 0 ? "Tüm soruları doğru cevapladınız." : `${n} soruyu yanlış cevapladınız — nedenlerini aşağıda görebilirsiniz.`),
          yours: "Sizin cevabınız",
          correct: "Doğru cevap",
          why: "Neden?",
        };
  const answerLabel = (a?: "PHISHING" | "LEGITIMATE") =>
    a === "PHISHING" ? t.answerPhishing : a === "LEGITIMATE" ? t.answerLegit : "—";

  return (
    <>
      {passed && <ConfettiEffect />}
      <main className="mx-auto w-full max-w-2xl px-4 py-12 text-center">
        <div
          className={`inline-flex items-center justify-center w-24 h-24 rounded-full mb-6 ${
            passed ? "bg-green-100 border-4 border-green-200" : "bg-red-100 border-4 border-red-200"
          }`}
        >
          {passed ? (
            <Trophy className="w-12 h-12 text-yellow-500" />
          ) : (
            <XCircle className="w-12 h-12 text-red-500" />
          )}
        </div>

        <h1 className={`text-3xl font-bold mb-2 ${passed ? "text-green-600" : "text-red-600"}`}>
          {passed ? t.resultPassTitle : t.resultFailTitle}
        </h1>

        <p className="text-slate-500 mb-6">
          {passed ? t.resultPassDesc : t.resultFailDesc(total, threshold)}
        </p>

        <div className="bg-white border border-slate-200 rounded-2xl p-8 mb-8 shadow-sm">
          <div className="relative w-32 h-32 mx-auto mb-4">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e2e8f0" strokeWidth="2.5" />
              <circle
                cx="18" cy="18" r="15.9" fill="none"
                stroke={passed ? "#22c55e" : "#ef4444"}
                strokeWidth="2.5"
                strokeDasharray={`${(correct / total) * 100} 100`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-3xl font-bold ${passed ? "text-green-600" : "text-red-600"}`}>
                {correct}/{total}
              </span>
              <span className="text-slate-500 text-xs">{t.correctLabel}</span>
            </div>
          </div>
          <p className="text-slate-500 text-sm">{t.attemptHash(attempt.attemptNo)}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-8 shadow-sm text-left">
          <h2 className="text-sm font-semibold text-slate-900">{t.reviewTitle}</h2>
          <p className={`mb-4 mt-1 text-xs ${wrongCount ? "text-red-600" : "text-green-700"}`}>{L.wrongSummary(wrongCount)}</p>
          <ul className="space-y-2">
            {review.map((r, i) => (
              <li
                key={r.id}
                className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 ${
                  r.isCorrect ? "border-green-200 bg-green-50/50" : "border-red-200 bg-red-50/50"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full ${
                    r.isCorrect ? "bg-green-600" : "bg-red-500"
                  }`}
                >
                  {r.isCorrect ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 text-white" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-800">
                    {i + 1}. {r.title}
                  </p>
                  {r.isCorrect ? (
                    <p className="text-xs text-slate-500 mt-0.5">
                      {t.yourAnswer}: <span className="font-medium">{answerLabel(r.given)}</span>
                    </p>
                  ) : (
                    <>
                      {/* Hatalı cevap: verilen cevap ve doğru cevap yan yana + açıklama */}
                      <div className="mt-2 flex flex-wrap gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-white px-2.5 py-1 text-red-700">
                          <XCircle className="h-3.5 w-3.5" />
                          {L.yours}: <strong className="line-through decoration-red-400">{answerLabel(r.given)}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-white px-2.5 py-1 text-green-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {L.correct}: <strong>{answerLabel(r.correctAnswer)}</strong>
                        </span>
                      </div>
                      <div className="mt-2 rounded-lg bg-white/80 px-3 py-2 text-xs text-slate-600">
                        <p className="font-semibold text-slate-800">
                          {L.why} {r.resultTitle}
                        </p>
                        <p className="mt-0.5 leading-relaxed">{r.explanation}</p>
                      </div>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          {passed ? (
            <>
              <CertificateButton label={t.downloadCertificate} />
              <Link href="/dashboard">
                <Button className="w-full bg-green-600 hover:bg-green-700 text-white">
                  {t.backToDashboard}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Link href="/video">
                <Button variant="outline" className="w-full border-slate-300 text-slate-700 hover:bg-slate-100">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  {t.rewatchVideo}
                </Button>
              </Link>
              <Link href="/quiz">
                <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                  {t.retryQuiz}
                </Button>
              </Link>
            </>
          )}
        </div>
      </main>
    </>
  );
}
