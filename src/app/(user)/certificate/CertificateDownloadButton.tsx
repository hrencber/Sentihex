"use client";

import { useState } from "react";

export default function CertificateDownloadButton({
  label,
  lang,
}: {
  label: string;
  lang: "TR" | "EN";
}) {
  const [loading, setLoading] = useState(false);

  async function handleDownload() {
    setLoading(true);
    try {
      const card = document.getElementById("cert-card");
      if (!card) return;

      let downloaded = false;

      try {
        // html-to-image uses foreignObject — browser renders HTML natively,
        // so modern CSS (lab/oklch, gradients, border-radius) all work correctly.
        const { toPng } = await import("html-to-image");
        const { jsPDF } = await import("jspdf");

        const dataUrl = await toPng(card, {
          pixelRatio: 2,
          cacheBust: true,
          backgroundColor: "#ffffff",
        });

        // Create PDF sized to the card's aspect ratio
        const img = new Image();
        await new Promise<void>((resolve) => {
          img.onload = () => resolve();
          img.src = dataUrl;
        });

        const pdfW = 297; // mm (A4 width)
        const pdfH = (img.naturalHeight / img.naturalWidth) * pdfW;

        const pdf = new jsPDF({
          orientation: pdfW > pdfH ? "landscape" : "portrait",
          unit: "mm",
          format: [pdfW, pdfH],
        });

        pdf.addImage(dataUrl, "PNG", 0, 0, pdfW, pdfH);

        const filename =
          lang === "TR"
            ? "phishing-awareness-sertifika.pdf"
            : "phishing-awareness-certificate.pdf";

        pdf.save(filename);
        downloaded = true;
      } catch {
        // Fallback: browser print dialog
      }

      if (!downloaded) {
        window.print();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleDownload}
      disabled={loading}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        background: loading
          ? "linear-gradient(135deg, #6b7280, #9ca3af)"
          : "linear-gradient(135deg, #2563eb, #7c3aed)",
        color: "#fff",
        border: "none",
        borderRadius: "14px",
        padding: "13px 26px",
        fontSize: "14px",
        fontWeight: 600,
        cursor: loading ? "not-allowed" : "pointer",
        boxShadow: loading ? "none" : "0 4px 18px rgba(124,58,237,0.45)",
        transition: "all 0.2s",
        fontFamily: "'Segoe UI', system-ui, sans-serif",
      }}
    >
      {loading ? (
        <>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={{ animation: "spin 1s linear infinite" }}
          >
            <path d="M21 12a9 9 0 11-6.219-8.56" strokeLinecap="round" />
          </svg>
          {lang === "TR" ? "Hazırlanıyor..." : "Preparing..."}
        </>
      ) : (
        <>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          {label}
        </>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </button>
  );
}
