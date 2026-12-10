/** Senaryolarda kullanılan marka logoları — gerçek vektör (SVG), her ekranda keskin */

export function CocaColaLogo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 50" className={className} role="img" aria-label="Coca-Cola">
      <text
        x="110"
        y="38"
        textAnchor="middle"
        fontFamily="'Brush Script MT','Segoe Script','Lucida Handwriting',cursive"
        fontSize="42"
        fontStyle="italic"
        fill="#F40009"
      >
        Coca-Cola
      </text>
    </svg>
  );
}

export function PayPalLogo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 132 40" className={className} role="img" aria-label="PayPal">
      <text fontFamily="Arial, Helvetica, sans-serif" fontWeight="700" fontStyle="italic" fontSize="30">
        <tspan x="4" y="30" fill="#003087">Pay</tspan>
        <tspan fill="#009cde">Pal</tspan>
      </text>
    </svg>
  );
}

export function OneDriveLogo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {/* Bulut işareti (OneDrive mavisi tonları) */}
      <svg viewBox="0 0 48 30" className="h-7 w-11" role="img" aria-label="OneDrive">
        <path d="M19.6 6.6A11 11 0 0 1 39 11.4a8 8 0 0 1 1.3 15.9H20.2z" fill="#0364B8" />
        <path d="M19.6 6.6 12.4 27.3H9A9 9 0 0 1 7.6 9.4a11 11 0 0 1 12-2.8z" fill="#0078D4" />
        <path d="M39 11.4a8 8 0 0 1 1.3 15.9H12.4l7.2-13.1a9.5 9.5 0 0 1 19.4-2.8z" fill="#1490DF" />
        <path d="M40.3 27.3H12.4L20 15.5a9 9 0 0 1 12.7-1.6L46 25a8 8 0 0 1-5.7 2.3z" fill="#28A8EA" />
      </svg>
      <span className="text-xl font-semibold" style={{ color: "#0078D4", fontFamily: "'Segoe UI', Arial, sans-serif" }}>
        OneDrive
      </span>
    </span>
  );
}

export function NetflixLogo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 28" className={className} role="img" aria-label="Netflix">
      <text
        x="0"
        y="22"
        fontFamily="'Arial Narrow', Arial, sans-serif"
        fontWeight="800"
        fontSize="24"
        letterSpacing="0.5"
        fill="#E50914"
      >
        NETFLIX
      </text>
    </svg>
  );
}

export function GoogleLogo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 104 34" className={className} role="img" aria-label="Google">
      <text fontFamily="Arial, Helvetica, sans-serif" fontWeight="500" fontSize="28">
        <tspan x="2" y="27" fill="#4285F4">G</tspan>
        <tspan fill="#EA4335">o</tspan>
        <tspan fill="#FBBC05">o</tspan>
        <tspan fill="#4285F4">g</tspan>
        <tspan fill="#34A853">l</tspan>
        <tspan fill="#EA4335">e</tspan>
      </text>
    </svg>
  );
}

export function UpsLogo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 72" className={className} role="img" aria-label="UPS">
      <path d="M32 3 5 11v27c0 17.5 13.5 27 27 31 13.5-4 27-13.5 27-31V11L32 3z" fill="#644117" />
      <text
        x="32"
        y="48"
        textAnchor="middle"
        fontFamily="Arial, Helvetica, sans-serif"
        fontWeight="800"
        fontStyle="italic"
        fontSize="22"
        fill="#FFB406"
      >
        ups
      </text>
    </svg>
  );
}

/** Google Docs / doküman ikonu */
export function GoogleDocIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} role="img" aria-label="Doc">
      <path d="M6 2h7l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#4285F4" />
      <path d="M13 2l5 5h-5V2z" fill="#A1C2FA" />
      <rect x="8" y="11" width="8" height="1.3" rx="0.5" fill="#fff" />
      <rect x="8" y="14" width="8" height="1.3" rx="0.5" fill="#fff" />
      <rect x="8" y="17" width="5" height="1.3" rx="0.5" fill="#fff" />
    </svg>
  );
}
