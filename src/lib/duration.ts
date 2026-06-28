/** ms cinsinden süreyi okunabilir biçime çevirir (örn. "2 sa 15 dk" / "2h 15m"). */
export function formatDuration(ms: number, lang: "TR" | "EN"): string {
  if (ms <= 0) return lang === "EN" ? "—" : "—";
  const totalMin = Math.round(ms / 60000);
  const days = Math.floor(totalMin / (60 * 24));
  const hours = Math.floor((totalMin % (60 * 24)) / 60);
  const mins = totalMin % 60;

  const d = lang === "EN" ? "d" : "g";
  const h = lang === "EN" ? "h" : "sa";
  const m = lang === "EN" ? "m" : "dk";

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}${d}`);
  if (hours > 0) parts.push(`${hours}${h}`);
  if (mins > 0 && days === 0) parts.push(`${mins}${m}`); // gün varsa dakikayı gizle
  if (parts.length === 0) return `< 1${m}`;
  return parts.join(" ");
}

/** Sayı dizisinin medyanını döndürür. */
export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
