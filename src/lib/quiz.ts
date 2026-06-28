export const PASS_RATIO = 0.7;

export function isPassed(correct: number, total: number): boolean {
  if (total === 0) return false;
  return correct / total >= PASS_RATIO;
}

export function passThreshold(total: number): number {
  return Math.ceil(total * PASS_RATIO);
}

export type Lang = "EN" | "TR";

export const quizLabels = {
  EN: {
    phishing: "Phishing",
    legitimate: "Legitimate",
    showMe: "Show me",
    next: "Next",
    nextQuestion: "Next question",
    finish: "See results",
    correct: "Correct!",
    incorrect: "Incorrect!",
    questionOf: (a: number, b: number) => `Question ${a} of ${b}`,
    title: "Can you spot when you're being phished?",
  },
  TR: {
    phishing: "Phishing",
    legitimate: "Güvenli",
    showMe: "Göster",
    next: "Sonraki",
    nextQuestion: "Sonraki soru",
    finish: "Sonuçları gör",
    correct: "Doğru.",
    incorrect: "Yanlış.",
    questionOf: (a: number, b: number) => `${a} / ${b} soru`,
    title: "Kimlik avına maruz kaldığınızda bunu tespit edebiliyor musunuz?",
  },
} as const;
