export const PASS_RATIO = 0.7;

// ratio: Admin > Eğitimler > Phishing Awareness'tan ayarlanabilir (varsayılan PASS_RATIO)
export function isPassed(correct: number, total: number, ratio: number = PASS_RATIO): boolean {
  if (total === 0) return false;
  return correct / total >= ratio;
}

export function passThreshold(total: number, ratio: number = PASS_RATIO): number {
  return Math.ceil(total * ratio);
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
    introTitle: "Before you start",
    introBody:
      "The quiz takes about 10 minutes in total. Please set aside enough time and complete it in one sitting without leaving the page.",
    introProceed: "Continue",
    introLater: "Continue later",
    tabWarning: "Please stay on this page while taking the quiz. Tab changes are recorded.",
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
    introTitle: "Başlamadan önce",
    introBody:
      "Quiz toplamda yaklaşık 10 dakika sürer. Lütfen yeterli zaman ayırın ve sayfadan ayrılmadan tek seferde tamamlayın.",
    introProceed: "Devam et",
    introLater: "Daha sonra devam et",
    tabWarning: "Quiz sırasında lütfen bu sayfada kalın. Sekme değişiklikleri kaydedilir.",
  },
} as const;
