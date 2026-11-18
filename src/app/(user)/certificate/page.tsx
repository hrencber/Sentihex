import { redirect } from "next/navigation";
import { Poppins } from "next/font/google";
import { getFreshSession } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { BRAND_GRADIENT, CERT_BRANDS, PALETTE } from "@/lib/certificate-brand";
import CertificateDownloadButton from "./CertificateDownloadButton";

// Kurumsal yazı tipi (palet görselindeki font) — Türkçe karakterler için latin-ext
const poppins = Poppins({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"] });

const t = {
  TR: {
    heading: "TAMAMLAMA SERTİFİKASI",
    certifies: "Bu belge,",
    before: "",
    completed: "Phishing Farkındalık (Kimlik Avı) Eğitimi",
    after: "programını başarıyla tamamladığını onaylar.",
    scoreLabel: "Quiz Puanı",
    dateLabel: "Tamamlanma Tarihi",
    issuedLabel: "Düzenlenme Tarihi",
    idLabel: "Sertifika No",
    signatureLabel: "Eğitim Koordinatörü",
    verified: "DOĞRULANDI",
    powered: "Sentihex Güvenlik Farkındalık Platformu ile düzenlenmiştir",
    btnLabel: "Sertifikayı İndir",
    locale: "tr-TR" as const,
    pct: (n: number) => `%${n}`,
  },
  EN: {
    heading: "CERTIFICATE OF COMPLETION",
    certifies: "This is to certify that",
    before: "has successfully completed the",
    completed: "Phishing Awareness Training",
    after: "",
    scoreLabel: "Quiz Score",
    dateLabel: "Completion Date",
    issuedLabel: "Issue Date",
    idLabel: "Certificate No",
    signatureLabel: "Training Coordinator",
    verified: "VERIFIED",
    powered: "Issued via the Sentihex Security Awareness Platform",
    btnLabel: "Download Certificate",
    locale: "en-GB" as const,
    pct: (n: number) => `${n}%`,
  },
};

/** Logodaki damla deseninden esinlenen nokta halkası (dekor). */
function DotRing({ size, color, opacity }: { size: number; color: string; opacity: number }) {
  const dots: { x: number; y: number; r: number }[] = [];
  const rings = [
    { radius: 46, count: 18, r: 3.6 },
    { radius: 34, count: 14, r: 2.6 },
    { radius: 23, count: 10, r: 1.7 },
  ];
  for (const ring of rings) {
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + (ring.radius % 7);
      dots.push({ x: 50 + Math.cos(a) * ring.radius, y: 50 + Math.sin(a) * ring.radius, r: ring.r });
    }
  }
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ opacity }} aria-hidden>
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={color} />
      ))}
    </svg>
  );
}

export default async function CertificatePage() {
  const session = await getFreshSession();
  if (!session) redirect("/login");

  const attempt = await prisma.phishingAttempt.findFirst({
    where: { userId: session.userId, passed: true },
    orderBy: { completedAt: "desc" },
  });
  if (!attempt) redirect("/dashboard");

  const lang: "TR" | "EN" = session.language === "EN" ? "EN" : "TR";
  const text = t[lang];
  const brand = CERT_BRANDS[lang];

  const fmt = (d: Date) => d.toLocaleDateString(text.locale, { day: "numeric", month: "long", year: "numeric" });
  const completionDate = fmt(new Date(attempt.completedAt));
  const issueDate = fmt(new Date());
  const scorePct = Math.round((attempt.correct / attempt.total) * 100);
  const certNo = attempt.id.slice(0, 16).toUpperCase();

  // Yatay (Waternet) ve dikey (Purunity) logo için farklı yükseklik
  const logoHeight = brand.orientation === "horizontal" ? 52 : 84;
  const logoWidth = Math.round(logoHeight * brand.logoAspect);

  return (
    <>
      <div className="no-print" style={{ position: "fixed", bottom: "28px", right: "28px", zIndex: 50 }}>
        <CertificateDownloadButton label={text.btnLabel} lang={lang} />
      </div>

      <div
        className={poppins.className}
        style={{
          minHeight: "100vh",
          background: `linear-gradient(160deg, ${PALETTE.white} 0%, #eef8fb 55%, #dff1f6 100%)`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "48px 24px",
        }}
      >
        {/* ===== SERTİFİKA KARTI ===== */}
        <div
          id="cert-card"
          style={{
            width: "880px",
            maxWidth: "100%",
            background: PALETTE.fullWhite,
            position: "relative",
            overflow: "hidden",
            borderRadius: "18px",
            border: `1px solid ${PALETTE.lightBlue2}`,
            boxShadow: "0 30px 80px rgba(25,165,211,0.18), 0 6px 18px rgba(30,25,20,0.08)",
            color: PALETTE.black,
          }}
        >
          {/* Üst marka şeridi */}
          <div style={{ height: "10px", background: BRAND_GRADIENT }} />

          {/* Dekor: damla noktaları */}
          <div style={{ position: "absolute", top: "150px", right: "-80px", pointerEvents: "none" }}>
            <DotRing size={240} color={PALETTE.lightBlue2} opacity={0.5} />
          </div>
          <div style={{ position: "absolute", bottom: "-90px", left: "-90px", pointerEvents: "none" }}>
            <DotRing size={260} color={PALETTE.lightBlue2} opacity={0.4} />
          </div>

          <div style={{ position: "relative", padding: "34px 56px 30px" }}>
            {/* Logo + sertifika no */}
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "24px" }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- html-to-image ile PDF'e aktarılıyor */}
              <img src={brand.logo} alt={brand.name} width={logoWidth} height={logoHeight} style={{ height: `${logoHeight}px`, width: "auto" }} />
              <div style={{ textAlign: "right", paddingTop: "4px" }}>
                <div style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.12em", color: PALETTE.gray, textTransform: "uppercase" }}>
                  {text.idLabel}
                </div>
                <div style={{ fontSize: "12px", fontWeight: 500, color: PALETTE.black, fontFamily: "ui-monospace, monospace", marginTop: "2px" }}>
                  {certNo}
                </div>
              </div>
            </div>

            {/* Başlık ve isim */}
            <div style={{ textAlign: "center", marginTop: brand.orientation === "horizontal" ? "40px" : "26px" }}>
              <div
                style={{
                  display: "inline-block",
                  fontSize: "12px",
                  fontWeight: 600,
                  letterSpacing: "0.28em",
                  color: PALETTE.blue,
                  marginBottom: "18px",
                }}
              >
                {text.heading}
              </div>
              <div style={{ fontSize: "14px", color: PALETTE.gray, marginBottom: "8px" }}>{text.certifies}</div>
              <div style={{ fontSize: "44px", fontWeight: 600, lineHeight: 1.15, letterSpacing: "-0.01em" }}>
                {session.name}
              </div>
              <div
                style={{
                  width: "120px",
                  height: "4px",
                  borderRadius: "4px",
                  background: BRAND_GRADIENT,
                  margin: "16px auto 18px",
                }}
              />
              {text.before && <div style={{ fontSize: "14px", color: "#4b4743", marginBottom: "10px" }}>{text.before}</div>}
              <div
                style={{
                  display: "inline-block",
                  padding: "6px 16px",
                  borderRadius: "999px",
                  background: "#e9f6fa",
                  color: "#0f7fa6",
                  fontWeight: 600,
                  fontSize: "15px",
                }}
              >
                {text.completed}
              </div>
              {text.after && <div style={{ fontSize: "14px", color: "#4b4743", marginTop: "10px" }}>{text.after}</div>}
            </div>

            {/* İstatistikler */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "14px", marginTop: "30px" }}>
              {[
                { label: text.scoreLabel, value: `${attempt.correct}/${attempt.total}`, sub: text.pct(scorePct), big: true },
                { label: text.dateLabel, value: completionDate },
                { label: text.issuedLabel, value: issueDate },
              ].map((s) => (
                <div
                  key={s.label}
                  style={{
                    flex: "1 1 160px",
                    background: PALETTE.white,
                    border: `1px solid #f3e9e1`,
                    borderRadius: "14px",
                    padding: "14px 16px",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.12em", color: PALETTE.gray, textTransform: "uppercase" }}>
                    {s.label}
                  </div>
                  <div style={{ fontSize: s.big ? "26px" : "15px", fontWeight: 600, marginTop: "6px", lineHeight: 1.2 }}>
                    {s.value}
                  </div>
                  {s.sub && <div style={{ fontSize: "12px", color: PALETTE.green, fontWeight: 600, marginTop: "2px" }}>{s.sub}</div>}
                </div>
              ))}
            </div>

            {/* İmza + mühür */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "flex-end", justifyContent: "space-between", marginTop: "30px" }}>
              <div style={{ fontSize: "10px", color: PALETTE.gray, maxWidth: "300px", lineHeight: 1.5 }}>{text.powered}</div>

              <div style={{ display: "flex", alignItems: "flex-end", gap: "26px" }}>
                <div style={{ textAlign: "center" }}>
                  <div
                    style={{
                      width: "170px",
                      borderBottom: `1.5px solid ${PALETTE.black}`,
                      paddingBottom: "4px",
                      marginBottom: "6px",
                      fontSize: "20px",
                      fontWeight: 500,
                      fontStyle: "italic",
                      color: PALETTE.blue,
                    }}
                  >
                    {brand.name}
                  </div>
                  <div style={{ fontSize: "10px", color: PALETTE.gray, letterSpacing: "0.06em" }}>{text.signatureLabel}</div>
                </div>

                {/* Doğrulama mührü */}
                <div
                  style={{
                    width: "82px",
                    height: "82px",
                    borderRadius: "50%",
                    background: BRAND_GRADIENT,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    position: "relative",
                    flexShrink: 0,
                    boxShadow: "0 6px 16px rgba(25,165,211,0.35)",
                  }}
                >
                  <div style={{ position: "absolute", inset: "5px", borderRadius: "50%", border: "1.5px dashed rgba(255,255,255,0.7)" }} />
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" style={{ position: "relative" }}>
                    <path d="M5 12.5l4.2 4.2L19 7" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <div style={{ fontSize: "7px", fontWeight: 700, color: "#ffffff", letterSpacing: "0.1em", marginTop: "1px", position: "relative" }}>
                    {text.verified}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Alt marka şeridi */}
          <div style={{ height: "10px", background: BRAND_GRADIENT }} />
        </div>
      </div>

      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { margin: 0; background: ${PALETTE.white}; }
        }
      `}</style>
    </>
  );
}
