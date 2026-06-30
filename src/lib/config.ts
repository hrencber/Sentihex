// Bir tarihe kaç gün kaldığını hesaplar (gün başlangıcına göre yuvarlar)
export function daysLeftFrom(deadline: Date): number {
  const diff = deadline.getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function deadlineFormatted(date: Date, locale: "tr" | "en" = "tr"): string {
  return date.toLocaleDateString(locale === "tr" ? "tr-TR" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// HTML <input type="date"> için YYYY-MM-DD formatı
export function deadlineToInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}
