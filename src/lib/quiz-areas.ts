// Quiz Senaryoları alanları — her eğitimin kendi quiz senaryo alanı olur.
// Yeni bir eğitime quiz eklemek için buraya bir kayıt ve
// src/app/admin/quiz/<slug>/page.tsx sayfası eklenir.

export type QuizArea = {
  slug: string;
  title: { TR: string; EN: string };
  description: { TR: string; EN: string };
  /** Senaryo sayısını döndürür (kartta gösterilir) */
  scenarioCount: () => number;
};

import { scenarios } from "@/lib/scenarios-meta";

export const QUIZ_AREAS: QuizArea[] = [
  {
    slug: "phishing-awareness",
    title: { TR: "Phishing Awareness", EN: "Phishing Awareness" },
    description: {
      TR: "E-posta ve SMS senaryoları — çalışan oltalama mı, güvenli mi karar verir.",
      EN: "Email and SMS scenarios — the employee decides whether it is phishing or legitimate.",
    },
    scenarioCount: () => scenarios.length,
  },
];
