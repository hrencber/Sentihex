import { redirect } from "next/navigation";
import { getFreshSession } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import CertificateDownloadButton from "./CertificateDownloadButton";

export const dynamic = "force-dynamic";

const t = {
  TR: {
    heading: "TAMAMLAMA SERTİFİKASI",
    certifies: "Bu belge aşağıdaki kişinin",
    completed: "Phishing Awareness (Kimlik Avı Farkındalık) Eğitimi'ni",
    completedSub: "başarıyla tamamladığını resmi olarak onaylar.",
    scoreLabel: "QUIZ PUANI",
    dateLabel: "TAMAMLANMA TARİHİ",
    issuedLabel: "DÜZENLEME TARİHİ",
    idLabel: "SERTİFİKA NO",
    orgName: "OmniHex — Security Awareness Training",
    signatureLabel: "Yetkili İmza",
    directorTitle: "Eğitim Koordinatörü",
    btnLabel: "Sertifikayı İndir",
    locale: "tr-TR" as const,
    pct: (n: number) => `%${n}`,
  },
  EN: {
    heading: "CERTIFICATE OF COMPLETION",
    certifies: "This is to certify that",
    completed: "has successfully completed the",
    completedSub: "Phishing Awareness Training Program.",
    scoreLabel: "QUIZ SCORE",
    dateLabel: "COMPLETION DATE",
    issuedLabel: "ISSUE DATE",
    idLabel: "CERTIFICATE NO",
    orgName: "OmniHex — Security Awareness Training",
    signatureLabel: "Authorized Signature",
    directorTitle: "Training Coordinator",
    btnLabel: "Download Certificate",
    locale: "en-US" as const,
    pct: (n: number) => `${n}%`,
  },
};

const NAVY = "#0c1f3f";
const NAVY_LIGHT = "#1a3560";
const GOLD = "#b8932a";
const GOLD_LIGHT = "#f5e9c8";
const GOLD_MID = "#d4a93a";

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

  const completionDate = new Date(attempt.completedAt).toLocaleDateString(text.locale, {
    day: "numeric", month: "long", year: "numeric",
  });
  const issueDate = new Date().toLocaleDateString(text.locale, {
    day: "numeric", month: "long", year: "numeric",
  });
  const scorePct = Math.round((attempt.correct / attempt.total) * 100);
  const certNo = attempt.id.slice(0, 16).toUpperCase();

  return (
    <>
      {/* İndir butonu — sağ alt köşe, baskıda gizli */}
      <div className="no-print" style={{
        position: "fixed", bottom: "28px", right: "28px", zIndex: 50,
      }}>
        <CertificateDownloadButton label={text.btnLabel} lang={lang} />
      </div>

      {/* Sayfa arka planı */}
      <div style={{
        minHeight: "100vh",
        background: `linear-gradient(160deg, ${NAVY} 0%, #172d5c 50%, #0e2040 100%)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "48px 24px",
        fontFamily: "'Segoe UI', Georgia, system-ui, serif",
      }}>

        {/* ===== SERTİFİKA KARTI ===== */}
        <div
          id="cert-card"
          style={{
            width: "860px",
            maxWidth: "100%",
            background: "#ffffff",
            position: "relative",
            /* Dış lacivert çerçeve */
            border: `3px solid ${NAVY}`,
            borderRadius: "4px",
            /* Gölge */
            boxShadow: "0 24px 80px rgba(0,0,0,0.55), 0 4px 16px rgba(0,0,0,0.3)",
          }}
        >
          {/* ─── İç altın çerçeve ─── */}
          <div style={{
            position: "absolute",
            inset: "10px",
            border: `1.5px solid ${GOLD}`,
            borderRadius: "2px",
            pointerEvents: "none",
            zIndex: 1,
          }} />

          {/* ─── Köşe süslemeleri ─── */}
          {[
            { top: 6, left: 6 },
            { top: 6, right: 6 },
            { bottom: 6, left: 6 },
            { bottom: 6, right: 6 },
          ].map((pos, i) => (
            <div key={i} style={{
              position: "absolute",
              ...pos,
              width: "22px", height: "22px",
              border: `2px solid ${GOLD_MID}`,
              borderRadius: "1px",
              zIndex: 2,
            }} />
          ))}

          {/* ─── Lacivert üst şerit ─── */}
          <div style={{
            background: NAVY,
            padding: "18px 48px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}>
            {/* Logo + kurum adı */}
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div style={{
                width: "38px", height: "38px",
                background: GOLD,
                borderRadius: "50%",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
              }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2L3 7v5c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7L12 2z" fill={NAVY} />
                </svg>
              </div>
              <div>
                <div style={{ color: "#ffffff", fontSize: "13px", fontWeight: 700, letterSpacing: "0.05em" }}>
                  PHISHING AWARENESS
                </div>
                <div style={{ color: GOLD_MID, fontSize: "10px", letterSpacing: "0.08em", marginTop: "2px" }}>
                  TRAINING PLATFORM
                </div>
              </div>
            </div>

            {/* Sertifika no */}
            <div style={{ textAlign: "right" }}>
              <div style={{ color: GOLD_LIGHT, fontSize: "9px", letterSpacing: "0.12em", marginBottom: "3px" }}>
                {text.idLabel}
              </div>
              <div style={{ color: GOLD_MID, fontSize: "11px", fontFamily: "monospace", letterSpacing: "0.06em" }}>
                {certNo}
              </div>
            </div>
          </div>

          {/* ─── Altın çizgi ayırıcı ─── */}
          <div style={{ height: "3px", background: `linear-gradient(90deg, ${NAVY}, ${GOLD}, ${GOLD_MID}, ${GOLD}, ${NAVY})` }} />

          {/* ─── Ana içerik ─── */}
          <div style={{ padding: "44px 60px 36px", position: "relative" }}>

            {/* Başlık */}
            <div style={{ textAlign: "center", marginBottom: "32px" }}>
              <div style={{
                fontSize: "11px", fontWeight: 700,
                letterSpacing: "0.22em", color: GOLD,
                marginBottom: "14px",
              }}>
                ✦ {text.heading} ✦
              </div>

              {/* Dekoratif çizgi */}
              <div style={{ display: "flex", alignItems: "center", gap: "10px", justifyContent: "center", marginBottom: "28px" }}>
                <div style={{ flex: 1, height: "1px", background: `linear-gradient(90deg, transparent, ${GOLD_MID})` }} />
                <div style={{ width: "6px", height: "6px", background: GOLD, transform: "rotate(45deg)" }} />
                <div style={{ flex: 1, height: "1px", background: `linear-gradient(90deg, ${GOLD_MID}, transparent)` }} />
              </div>

              {/* Certifies text */}
              <div style={{ fontSize: "13px", color: "#6b7280", fontStyle: "italic", marginBottom: "12px" }}>
                {text.certifies}
              </div>

              {/* İSİM */}
              <div style={{
                fontSize: "48px",
                fontWeight: 700,
                color: NAVY,
                letterSpacing: "-0.01em",
                lineHeight: 1.1,
                marginBottom: "14px",
                fontFamily: "Georgia, 'Times New Roman', serif",
              }}>
                {session.name}
              </div>

              {/* Completed text */}
              {lang === "EN" ? (
                <div style={{ fontSize: "14px", color: "#374151", lineHeight: 1.7 }}>
                  {text.completed}
                  <br />
                  <strong style={{ color: NAVY_LIGHT }}>{text.completedSub}</strong>
                </div>
              ) : (
                <div style={{ fontSize: "14px", color: "#374151", lineHeight: 1.7 }}>
                  <strong style={{ color: NAVY_LIGHT }}>{text.completed}</strong>
                  <br />
                  {text.completedSub}
                </div>
              )}
            </div>

            {/* ─── İkinci altın çizgi ─── */}
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "28px" }}>
              <div style={{ flex: 1, height: "1px", background: `linear-gradient(90deg, transparent, ${GOLD_MID})` }} />
              <div style={{ width: "6px", height: "6px", background: GOLD, transform: "rotate(45deg)" }} />
              <div style={{ flex: 1, height: "1px", background: `linear-gradient(90deg, ${GOLD_MID}, transparent)` }} />
            </div>

            {/* ─── İstatistikler ─── */}
            <div style={{ display: "flex", gap: "0", marginBottom: "36px" }}>
              {/* Quiz Puanı */}
              <div style={{ flex: 1, textAlign: "center", padding: "16px 12px", borderRight: `1px solid #e5e7eb` }}>
                <div style={{ fontSize: "9px", fontWeight: 700, letterSpacing: "0.14em", color: GOLD, marginBottom: "8px" }}>
                  {text.scoreLabel}
                </div>
                <div style={{ fontSize: "28px", fontWeight: 700, color: NAVY, lineHeight: 1 }}>
                  {attempt.correct}/{attempt.total}
                </div>
                <div style={{ fontSize: "12px", color: "#9ca3af", marginTop: "4px" }}>
                  {text.pct(scorePct)}
                </div>
              </div>

              {/* Tamamlanma tarihi */}
              <div style={{ flex: 1, textAlign: "center", padding: "16px 12px", borderRight: `1px solid #e5e7eb` }}>
                <div style={{ fontSize: "9px", fontWeight: 700, letterSpacing: "0.14em", color: GOLD, marginBottom: "8px" }}>
                  {text.dateLabel}
                </div>
                <div style={{ fontSize: "15px", fontWeight: 600, color: NAVY, lineHeight: 1.3 }}>
                  {completionDate}
                </div>
              </div>

              {/* Düzenleme tarihi */}
              <div style={{ flex: 1, textAlign: "center", padding: "16px 12px" }}>
                <div style={{ fontSize: "9px", fontWeight: 700, letterSpacing: "0.14em", color: GOLD, marginBottom: "8px" }}>
                  {text.issuedLabel}
                </div>
                <div style={{ fontSize: "15px", fontWeight: 600, color: NAVY, lineHeight: 1.3 }}>
                  {issueDate}
                </div>
              </div>
            </div>

            {/* ─── İmza ve mühür bölümü ─── */}
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
              {/* Kurum adı solda */}
              <div>
                <div style={{ fontSize: "11px", color: "#9ca3af", marginBottom: "2px" }}>
                  {text.orgName}
                </div>
                <div style={{ fontSize: "10px", color: "#d1d5db", fontFamily: "monospace" }}>
                  {certNo}
                </div>
              </div>

              {/* İmza + mühür sağda */}
              <div style={{ display: "flex", alignItems: "flex-end", gap: "24px" }}>
                {/* İmza alanı */}
                <div style={{ textAlign: "center" }}>
                  {/* İmza satırı */}
                  <div style={{
                    width: "140px",
                    borderBottom: `1.5px solid ${NAVY}`,
                    marginBottom: "6px",
                    paddingBottom: "4px",
                    /* Kursif imza efekti */
                    fontSize: "20px",
                    fontFamily: "Georgia, serif",
                    fontStyle: "italic",
                    color: NAVY_LIGHT,
                    letterSpacing: "0.02em",
                    lineHeight: 1,
                  }}>
                    OmniHex
                  </div>
                  <div style={{ fontSize: "9px", color: "#6b7280", letterSpacing: "0.08em" }}>
                    {text.signatureLabel}
                  </div>
                  <div style={{ fontSize: "9px", color: "#9ca3af", marginTop: "2px" }}>
                    {text.directorTitle}
                  </div>
                </div>

                {/* Resmi mühür */}
                <div style={{
                  width: "72px", height: "72px",
                  borderRadius: "50%",
                  border: `2px solid ${GOLD}`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                  background: GOLD_LIGHT,
                  flexShrink: 0,
                }}>
                  {/* İç daire */}
                  <div style={{
                    position: "absolute",
                    inset: "4px",
                    borderRadius: "50%",
                    border: `1px solid ${GOLD_MID}`,
                  }} />
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" style={{ position: "relative", zIndex: 1 }}>
                    <path
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                      stroke={NAVY}
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <div style={{ fontSize: "6px", fontWeight: 700, color: NAVY, letterSpacing: "0.06em", marginTop: "2px", position: "relative", zIndex: 1, textAlign: "center", lineHeight: 1.2 }}>
                    VERIFIED
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ─── Altın alt şerit ─── */}
          <div style={{ height: "3px", background: `linear-gradient(90deg, ${NAVY}, ${GOLD}, ${GOLD_MID}, ${GOLD}, ${NAVY})` }} />

          {/* ─── Lacivert alt şerit ─── */}
          <div style={{
            background: NAVY,
            height: "8px",
          }} />
        </div>
      </div>

      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { margin: 0; background: #0c1f3f; }
        }
      `}</style>
    </>
  );
}
