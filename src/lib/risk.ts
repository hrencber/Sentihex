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
 * Bir skoru risk seviyesine çevirir. YÜKSEK skor = DÜŞÜK risk (güvenli).
 * Ortalama skoru renklendirmek için de kullanılır.
 */
export function riskLevelFromScore(score: number): RiskLevel {
  if (score >= 70) return "low";
  if (score >= 40) return "medium";
  return "high";
}

/**
 * Kullanıcının güvenlik skorunu hesaplar. YÜKSEK skor = DÜŞÜK risk.
 * Eğitimi TAMAMLAYAN kişi 100, henüz tamamlamamış/başlamamış herkes 0 alır.
 * Şirket ortalaması böylece "tamamlama/güvenlik" oranına eşittir:
 * 100 = düşük risk (herkes tamamladı), 0 = yüksek risk.
 */
export function computeRiskScore(input: RiskInput): RiskResult {
  const score = input.status === "completed" ? 100 : 0;
  return { score, level: riskLevelFromScore(score) };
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
