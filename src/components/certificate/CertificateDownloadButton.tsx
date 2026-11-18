// Sertifikayı sunucuda üretilen PDF olarak indirir (/api/certificate…).
// Sunucu PDF'i şirkete göre doğru dil/logo ve gömülü Poppins fontuyla basar.
export default function CertificateDownloadButton({ label, href }: { label: string; href: string }) {
  return (
    <a
      href={href}
      download
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        background: "linear-gradient(135deg, #19a5d3, #6ecbdc)",
        color: "#fff",
        borderRadius: "14px",
        padding: "13px 26px",
        fontSize: "14px",
        fontWeight: 600,
        textDecoration: "none",
        boxShadow: "0 4px 18px rgba(25,165,211,0.45)",
      }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M12 3v12m0 0l-4.5-4.5M12 15l4.5-4.5M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {label}
    </a>
  );
}
