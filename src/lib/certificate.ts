import fs from "node:fs";
import path from "node:path";
import { jsPDF } from "jspdf";
import { CERT_BRANDS, PALETTE } from "@/lib/certificate-brand";
import type { CertificateData } from "@/lib/certificate-data";

// Sunucu tarafı sertifika PDF'i (indirme route'u + tamamlama e-postası eki).
// Tasarım, ekrandaki /certificate sayfasıyla aynı Waternet/Purunity kimliğini izler:
// TR → Waternet logosu, EN → Purunity logosu; kurumsal mavi gradyan, sıcak beyaz kartlar.
// Dil ve içerik lib/certificate-data.ts'te şirkete ve eğitime göre belirlenir.

const certText = {
  TR: {
    heading: "TAMAMLAMA SERTİFİKASI",
    certifies: "Bu belge,",
    before: "",
    after: "programını başarıyla tamamladığını onaylar.",
    dateLabel: "TAMAMLANMA TARİHİ",
    idLabel: "SERTİFİKA NO",
    signatureLabel: "Eğitim Koordinatörü",
    verified: "DOĞRULANDI",
    powered: "Sentihex Güvenlik Farkındalık Platformu ile düzenlenmiştir",
    locale: "tr-TR",
  },
  EN: {
    heading: "CERTIFICATE OF COMPLETION",
    certifies: "This is to certify that",
    before: "has successfully completed",
    after: "",
    dateLabel: "COMPLETION DATE",
    idLabel: "CERTIFICATE NO",
    signatureLabel: "Training Coordinator",
    verified: "VERIFIED",
    powered: "Issued via the Sentihex Security Awareness Platform",
    locale: "en-GB",
  },
} as const;

export function certificateFilename(data: Pick<CertificateData, "fileBase">): string {
  return `${data.fileBase}.pdf`;
}

type RGB = [number, number, number];

function hex(h: string): RGB {
  const v = h.replace("#", "");
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
}

function mix(a: RGB, b: RGB, t: number): RGB {
  return [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as RGB;
}

const BLUE = hex(PALETTE.blue);
const LIGHT_BLUE = hex(PALETTE.lightBlue);
const LIGHT_BLUE_2 = hex(PALETTE.lightBlue2);
const WARM_WHITE = hex(PALETTE.white);
const BLACK = hex(PALETTE.black);
const GRAY = hex(PALETTE.gray);
const GREEN = hex(PALETTE.green);

// ── Varlıklar (logolar + font) ───────────────────────────────────────────────
// public/certificate/* ve src/assets/fonts/* sunucu fonksiyonuna next.config
// (outputFileTracingIncludes) ile dahil edilir.

const assetCache = new Map<string, string | null>();

function readBase64(rel: string): string | null {
  if (assetCache.has(rel)) return assetCache.get(rel)!;
  let data: string | null = null;
  try {
    data = fs.readFileSync(path.join(process.cwd(), rel)).toString("base64");
  } catch {
    data = null;
  }
  assetCache.set(rel, data);
  return data;
}

/**
 * Türkçe karakterler (ğ, ş, ı, İ...) için Poppins TTF gömülür. Font dosyası yoksa
 * jsPDF'in yerleşik Helvetica'sına düşer (o durumda Türkçe karakterler bozulabilir).
 */
function setupFonts(doc: jsPDF): { regular: string; bold: string } {
  const regular = readBase64("src/assets/fonts/Poppins-Regular.ttf");
  const semibold = readBase64("src/assets/fonts/Poppins-SemiBold.ttf");
  if (!regular || !semibold) return { regular: "helvetica", bold: "helvetica" };
  doc.addFileToVFS("Poppins-Regular.ttf", regular);
  doc.addFont("Poppins-Regular.ttf", "Poppins", "normal");
  doc.addFileToVFS("Poppins-SemiBold.ttf", semibold);
  doc.addFont("Poppins-SemiBold.ttf", "Poppins", "bold");
  return { regular: "Poppins", bold: "Poppins" };
}

/** Yatay gradyan şerit (Blue → Light Blue) — ince dikdörtgenlerle. */
function gradientBar(doc: jsPDF, x: number, y: number, w: number, h: number) {
  const steps = 60;
  const sw = w / steps;
  for (let i = 0; i < steps; i++) {
    doc.setFillColor(...mix(BLUE, LIGHT_BLUE, i / (steps - 1)));
    doc.rect(x + i * sw, y, sw + 0.2, h, "F");
  }
}

/** Logodaki damla deseninden esinlenen nokta halkası. */
function dotRing(doc: jsPDF, cx: number, cy: number, scale: number, color: RGB) {
  doc.setFillColor(...color);
  const rings = [
    { radius: 46, count: 18, r: 3.6 },
    { radius: 34, count: 14, r: 2.6 },
    { radius: 23, count: 10, r: 1.7 },
  ];
  for (const ring of rings) {
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + (ring.radius % 7);
      doc.circle(cx + Math.cos(a) * ring.radius * scale, cy + Math.sin(a) * ring.radius * scale, ring.r * scale, "F");
    }
  }
}

export function generateCertificatePdf(opts: CertificateData): Buffer {
  const ct = certText[opts.lang];
  const brand = CERT_BRANDS[opts.lang];

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
  doc.setProperties({
    title: `${opts.programTitle} — ${opts.lang === "TR" ? "Sertifika" : "Certificate"}`,
    author: brand.name,
    subject: "Security Awareness Training Completion",
  });
  const font = setupFonts(doc);
  const W = 297;
  const H = 210;

  // Arka plan + kart
  doc.setFillColor(...WARM_WHITE);
  doc.rect(0, 0, W, H, "F");
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...LIGHT_BLUE_2);
  doc.setLineWidth(0.3);
  doc.roundedRect(8, 8, W - 16, H - 16, 5, 5, "FD");

  // Dekor: damla noktaları (kart köşelerinde, açık mavi)
  dotRing(doc, W - 24, 82, 0.34, mix(LIGHT_BLUE_2, [255, 255, 255], 0.45));
  dotRing(doc, 26, H - 52, 0.3, mix(LIGHT_BLUE_2, [255, 255, 255], 0.55));

  // Üst/alt marka şeritleri
  gradientBar(doc, 8, 8, W - 16, 3);
  gradientBar(doc, 8, H - 11, W - 16, 3);

  // Logo
  const logo = readBase64(`public${brand.logo}`);
  const logoH = brand.orientation === "horizontal" ? 15 : 28;
  const logoW = logoH * brand.logoAspect;
  if (logo) doc.addImage(`data:image/png;base64,${logo}`, "PNG", 24, 20, logoW, logoH, undefined, "FAST");
  else {
    doc.setFont(font.bold, "bold");
    doc.setFontSize(20);
    doc.setTextColor(...BLUE);
    doc.text(brand.name, 24, 30);
  }

  // Sertifika no (sağ üst)
  if (opts.certNo) {
    doc.setFont(font.bold, "bold");
    doc.setFontSize(7);
    doc.setTextColor(...GRAY);
    doc.text(ct.idLabel, W - 24, 23, { align: "right" });
    doc.setFont(font.regular, "normal"); // sertifika no da Poppins
    doc.setFontSize(9);
    doc.setTextColor(...BLACK);
    doc.text(opts.certNo, W - 24, 28, { align: "right" });
  }

  // Başlık
  let y = 66;
  doc.setFont(font.bold, "bold");
  doc.setFontSize(12);
  doc.setTextColor(...BLUE);
  doc.text(ct.heading, W / 2, y, { align: "center" });

  y += 11;
  doc.setFont(font.regular, "normal");
  doc.setFontSize(11);
  doc.setTextColor(...GRAY);
  doc.text(ct.certifies, W / 2, y, { align: "center" });

  // İsim
  y += 15;
  doc.setFont(font.bold, "bold");
  doc.setFontSize(32);
  doc.setTextColor(...BLACK);
  doc.text(opts.name, W / 2, y, { align: "center" });

  // Gradyan alt çizgi
  y += 6;
  gradientBar(doc, W / 2 - 18, y, 36, 1.2);

  // Program adı (açık mavi hap) + çevresindeki cümle
  y += 11;
  doc.setFont(font.regular, "normal");
  doc.setFontSize(11);
  doc.setTextColor(75, 71, 67);
  if (ct.before) {
    doc.text(ct.before, W / 2, y, { align: "center" });
    y += 9;
  }
  // Eğitim adı — uzun başlıklar küçültülür / en fazla iki satıra bölünür
  doc.setFont(font.bold, "bold");
  let titleSize = 13;
  doc.setFontSize(titleSize);
  while (doc.getTextWidth(opts.programTitle) > 200 && titleSize > 10) doc.setFontSize(--titleSize);
  const lines: string[] = doc.splitTextToSize(opts.programTitle, 200).slice(0, 2);
  const lineH = titleSize * 0.45;
  const pw = Math.max(...lines.map((l) => doc.getTextWidth(l))) + 14;
  const ph = lines.length * lineH + 4;
  doc.setFillColor(233, 246, 250);
  doc.roundedRect(W / 2 - pw / 2, y - lineH - 0.5, pw, ph, 4.5, 4.5, "F");
  doc.setTextColor(15, 127, 166);
  lines.forEach((l, i) => doc.text(l, W / 2, y + i * lineH, { align: "center" }));
  y += (lines.length - 1) * lineH;
  if (ct.after) {
    y += 9;
    doc.setFont(font.regular, "normal");
    doc.setFontSize(11);
    doc.setTextColor(75, 71, 67);
    doc.text(ct.after, W / 2, y, { align: "center" });
  }

  // İstatistik kartları
  const dateStr = new Date(opts.completedAt).toLocaleDateString(ct.locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const boxY = y + 14;
  const boxW = 70;
  const gap = 8;
  const startX = W / 2 - boxW - gap / 2;
  const boxes = [
    {
      label: opts.highlight.label.toLocaleUpperCase(ct.locale),
      value: opts.highlight.sub ? `${opts.highlight.value}  (${opts.highlight.sub})` : opts.highlight.value,
    },
    { label: ct.dateLabel, value: dateStr },
  ];
  boxes.forEach((b, i) => {
    const x = startX + i * (boxW + gap);
    doc.setFillColor(...WARM_WHITE);
    doc.setDrawColor(243, 233, 225);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, boxY, boxW, 20, 3.5, 3.5, "FD");
    doc.setFont(font.bold, "bold");
    doc.setFontSize(7);
    doc.setTextColor(...GRAY);
    doc.text(b.label, x + boxW / 2, boxY + 7, { align: "center" });
    doc.setFontSize(11.5);
    doc.setTextColor(...(i === 0 ? GREEN : BLACK));
    doc.text(b.value, x + boxW / 2, boxY + 15, { align: "center" });
  });

  // Alt bilgi (sol) + imza ve mühür (sağ)
  doc.setFont(font.regular, "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...GRAY);
  doc.text(ct.powered, 24, H - 17);

  const sigX = W - 104;
  doc.setFont(font.bold, "bold");
  doc.setFontSize(14);
  doc.setTextColor(...BLUE);
  doc.text(brand.name, sigX + 25, H - 29, { align: "center" });
  doc.setDrawColor(...BLACK);
  doc.setLineWidth(0.4);
  doc.line(sigX, H - 27, sigX + 50, H - 27);
  doc.setFont(font.regular, "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...GRAY);
  doc.text(ct.signatureLabel, sigX + 25, H - 22.5, { align: "center" });

  // Mühür
  const sx = W - 33;
  const sy = H - 32;
  for (let r = 12; r > 0; r -= 0.6) {
    doc.setFillColor(...mix(LIGHT_BLUE, BLUE, r / 12));
    doc.circle(sx, sy, r, "F");
  }
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.3);
  doc.setLineDashPattern([0.8, 0.8], 0);
  doc.circle(sx, sy, 10.5, "S");
  doc.setLineDashPattern([], 0);
  doc.setLineWidth(1.1);
  doc.lines(
    [
      [2.8, 2.8],
      [6, -6.2],
    ],
    sx - 4.6,
    sy - 1.4,
    [1, 1],
    "S"
  );
  doc.setFont(font.bold, "bold");
  doc.setFontSize(4.8);
  doc.setTextColor(255, 255, 255);
  doc.text(ct.verified, sx, sy + 6.5, { align: "center" });

  return Buffer.from(doc.output("arraybuffer"));
}
