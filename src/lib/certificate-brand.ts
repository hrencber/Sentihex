// Sertifika marka kimliği — Waternet / Purunity kurumsal renk paleti ve logoları.
// Türkçe sertifika → Waternet (dikey logo, "Suyun iyilik hali")
// İngilizce sertifika → Purunity (dikey logo, "Goodness in every drop")
// Hem ekrandaki sertifika (HTML) hem sunucu PDF'i (jsPDF) bu dosyayı kullanır.

export const PALETTE = {
  blue: "#19a5d3", // Waternet Purunity Blue
  lightBlue: "#6ecbdc", // Light Blue
  lightBlue2: "#b0dae4", // Light Blue 2
  white: "#fff8f3", // Waternet Purunity White (sıcak beyaz)
  fullWhite: "#ffffff",
  black: "#1e1914", // Waternet Purunity Black
  green: "#52c391", // Sustainability Green
  accent1: "#ffb9b9",
  accent2: "#c3c350",
  gray: "#818486",
} as const;

/** Light Gradient: Blue → Light Blue */
export const BRAND_GRADIENT = `linear-gradient(90deg, ${PALETTE.blue} 0%, ${PALETTE.lightBlue} 100%)`;

export type CertBrand = {
  name: string;
  /** public/ altındaki yol (HTML için) */
  logo: string;
  logoWhite: string;
  /** logo en/boy oranı (genişlik / yükseklik) */
  logoAspect: number;
  orientation: "horizontal" | "vertical";
};

export const CERT_BRANDS: Record<"TR" | "EN", CertBrand> = {
  TR: {
    name: "Waternet",
    logo: "/certificate/waternet-color.png",
    logoWhite: "/certificate/waternet-white.png",
    logoAspect: 3296 / 1966,
    orientation: "vertical",
  },
  EN: {
    name: "Purunity",
    logo: "/certificate/purunity-color.png",
    logoWhite: "/certificate/purunity-white.png",
    logoAspect: 2912 / 1943,
    orientation: "vertical",
  },
};
