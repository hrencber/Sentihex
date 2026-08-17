import { jsPDF } from "jspdf";

export type CertLang = "TR" | "EN";

const certText = {
  TR: {
    heading: "Sertifika",
    sub: "Bu belge, aşağıdaki kişinin",
    desc: "Phishing Awareness eğitimini başarıyla tamamladığını onaylar.",
    score: (c: number, t: number, d: string) => `Quiz Puanı: ${c}/${t}   •   Tamamlanma Tarihi: ${d}`,
    filename: "phishing-awareness-sertifika.pdf",
    locale: "tr-TR",
  },
  EN: {
    heading: "Certificate",
    sub: "This document certifies that",
    desc: "has successfully completed the Phishing Awareness Training.",
    score: (c: number, t: number, d: string) => `Quiz Score: ${c}/${t}   •   Completion Date: ${d}`,
    filename: "phishing-awareness-certificate.pdf",
    locale: "en-US",
  },
} as const;

export function certificateFilename(lang: CertLang): string {
  return certText[lang].filename;
}

type RGB = [number, number, number];

function hexToRgb(hex?: string | null): RGB {
  const fallback: RGB = [37, 99, 235]; // #2563eb
  if (!hex) return fallback;
  let h = hex.trim().replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return fallback;
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

// Bir rengi belirtilen oranda açar (0..1) — iç çerçeve ve süslemeler için
function tint([r, g, b]: RGB, amount: number): RGB {
  return [
    Math.round(r + (255 - r) * amount),
    Math.round(g + (255 - g) * amount),
    Math.round(b + (255 - b) * amount),
  ];
}

/**
 * Sunucu tarafında sertifika PDF'i üretir. Hem indirme route'u hem de
 * tamamlama e-postası eki bu fonksiyonu kullanır.
 */
export function generateCertificatePdf(opts: {
  name: string;
  correct: number;
  total: number;
  completedAt: Date;
  lang: CertLang;
  brandName?: string | null;
  primaryColor?: string | null;
}): Buffer {
  const ct = certText[opts.lang];
  const company = opts.brandName?.trim();
  const brand = company ? `${company}  •  Sentihex` : "Sentihex";
  const accent = hexToRgb(opts.primaryColor);
  const accentLight = tint(accent, 0.75);

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  doc.setProperties({
    title: "Phishing Awareness Certificate",
    author: brand,
    subject: "Security Awareness Training Completion",
  });
  const W = 297;
  const H = 210;

  // Arka plan
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, W, H, "F");

  // Dış çerçeve (marka rengi)
  doc.setDrawColor(...accent);
  doc.setLineWidth(4);
  doc.roundedRect(8, 8, W - 16, H - 16, 6, 6);

  // İç çerçeve (açık ton)
  doc.setDrawColor(...accentLight);
  doc.setLineWidth(1);
  doc.roundedRect(13, 13, W - 26, H - 26, 4, 4);

  // Üst süsleme çizgisi
  doc.setDrawColor(...accentLight);
  doc.setLineWidth(0.3);
  doc.line(30, 35, W - 30, 35);

  // Üst başlık
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(148, 163, 184);
  doc.text("PHISHING AWARENESS TRAINING", W / 2, 28, { align: "center" });

  doc.setFontSize(38);
  doc.setTextColor(15, 23, 42);
  doc.text(ct.heading, W / 2, 58, { align: "center" });

  doc.setDrawColor(...accentLight);
  doc.line(30, 63, W - 30, 63);

  // Ara metin
  doc.setFont("helvetica", "normal");
  doc.setFontSize(13);
  doc.setTextColor(100, 116, 139);
  doc.text(ct.sub, W / 2, 80, { align: "center" });

  // İsim
  doc.setFont("helvetica", "bold");
  doc.setFontSize(30);
  doc.setTextColor(...accent);
  doc.text(opts.name, W / 2, 100, { align: "center" });

  doc.setDrawColor(...accentLight);
  doc.setLineWidth(0.5);
  doc.line(80, 105, W - 80, 105);

  // Açıklama
  doc.setFont("helvetica", "normal");
  doc.setFontSize(13);
  doc.setTextColor(30, 41, 59);
  doc.text(ct.desc, W / 2, 120, { align: "center" });

  // Puan + Tarih
  const dateStr = new Date(opts.completedAt).toLocaleDateString(ct.locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  doc.setFontSize(11);
  doc.setTextColor(100, 116, 139);
  doc.text(ct.score(opts.correct, opts.total, dateStr), W / 2, 135, { align: "center" });

  // Alt süsleme çizgisi
  doc.setDrawColor(...accentLight);
  doc.setLineWidth(0.3);
  doc.line(30, 160, W - 30, 160);

  // Footer
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(brand, W / 2, 170, { align: "center" });

  return Buffer.from(doc.output("arraybuffer"));
}
