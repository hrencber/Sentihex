import type { StatusKey } from "./user-status";

export type RiskLevel = "low" | "medium" | "high";

export interface RiskInput {
  status: StatusKey;
  // En son denemedeki doğru/toplam (tamamlayan için geçen deneme)
  correct: number | null;
  total: number | null;
  // Toplam deneme sayısı (attemptNo)
  attemptCount: number;
}

export interface RiskResult {
  score: number; // 0 (güvenli) – 100 (yüksek risk)
  level: RiskLevel;
}

/**
 * Kullanıcının güvenlik risk skorunu hesaplar. Yüksek skor = yüksek risk.
 * Mevcut quiz/video verisinden türetilir, ekstra tablo gerekmez.
 */
export function computeRiskScore(input: RiskInput): RiskResult {
  const acc = input.total && input.total > 0 ? (input.correct ?? 0) / input.total : 0;

  let score: number;
  switch (input.status) {
    case "not_started":
      score = 100;
      break;
    case "in_progress":
      score = 80;
      break;
    case "video_done":
      score = 65;
      break;
    case "failed":
      // Düşük doğruluk → daha yüksek risk (55–85 arası)
      score = Math.round(85 - acc * 30);
      break;
    case "completed":
    default:
      // Tamamlayanlar: düşük doğruluk ve çok deneme riski artırır
      score = Math.round((1 - acc) * 40 + Math.max(0, input.attemptCount - 1) * 10);
      break;
  }

  score = Math.max(0, Math.min(100, score));
  const level: RiskLevel = score < 30 ? "low" : score <= 60 ? "medium" : "high";
  return { score, level };
}

export const RISK_LABELS: Record<RiskLevel, { TR: string; EN: string }> = {
  low: { TR: "Düşük Risk", EN: "Low Risk" },
  medium: { TR: "Orta Risk", EN: "Medium Risk" },
  high: { TR: "Yüksek Risk", EN: "High Risk" },
};

export const RISK_STYLES: Record<RiskLevel, string> = {
  low: "text-green-700 bg-green-100",
  medium: "text-amber-700 bg-amber-100",
  high: "text-red-700 bg-red-100",
};

export function riskLabel(level: RiskLevel, lang: string | null | undefined): string {
  return lang === "EN" ? RISK_LABELS[level].EN : RISK_LABELS[level].TR;
}
