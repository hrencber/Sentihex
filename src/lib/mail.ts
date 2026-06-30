import nodemailer from "nodemailer";

export type Branding = {
  companyName?: string | null;
  logoUrl?: string | null;
  primaryColor?: string | null;
  emailFrom?: string | null;
};

export type MailAttachment = {
  filename: string;
  content: Buffer;
  contentType?: string;
};

/** SMTP yapılandırması tam mı? */
export function isSmtpConfigured(): boolean {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

let cachedTransporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter {
  if (cachedTransporter) return cachedTransporter;
  cachedTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || "587"),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return cachedTransporter;
}

const BRAND_FALLBACK = "OmniHex";

function resolveColor(branding?: Branding): string {
  const c = branding?.primaryColor?.trim();
  // Basit hex doğrulaması; geçersizse varsayılan
  return c && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(c) ? c : "#2563eb";
}

/**
 * Şirket markasına göre HTML e-posta gövdesi üretir.
 * Üst bantta logo veya şirket adı, ana içerik, CTA butonu ve alt not yer alır.
 */
export function renderBrandedEmail(opts: {
  branding?: Branding;
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}): string {
  const { branding, heading, bodyHtml, ctaLabel, ctaUrl, footerNote } = opts;
  const color = resolveColor(branding);
  const brandName = branding?.companyName?.trim() || BRAND_FALLBACK;
  const logo = branding?.logoUrl?.trim();

  const headerInner = logo
    ? `<img src="${logo}" alt="${escapeHtml(brandName)}" style="max-height:40px;max-width:180px;display:block" />`
    : `<span style="color:#ffffff;font-size:18px;font-weight:700;letter-spacing:0.2px">${escapeHtml(
        brandName
      )}</span>`;

  const cta =
    ctaLabel && ctaUrl
      ? `<tr><td style="padding:8px 0 24px">
           <a href="${ctaUrl}" style="display:inline-block;padding:13px 28px;background:${color};color:#ffffff;border-radius:10px;text-decoration:none;font-weight:600;font-size:15px">
             ${escapeHtml(ctaLabel)}
           </a>
         </td></tr>`
      : "";

  const footer = footerNote
    ? `<p style="color:#94a3b8;font-size:12px;margin:4px 0 0">${footerNote}</p>`
    : "";

  return `
  <div style="background:#f1f5f9;padding:28px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 1px 3px rgba(15,23,42,0.08)">
      <tr>
        <td style="background:${color};padding:20px 28px">${headerInner}</td>
      </tr>
      <tr>
        <td style="padding:28px 28px 8px">
          <h1 style="color:#0f172a;font-size:20px;margin:0 0 12px">${escapeHtml(heading)}</h1>
          <div style="color:#475569;font-size:15px;line-height:1.6">${bodyHtml}</div>
        </td>
      </tr>
      <tr><td style="padding:8px 28px 0"><table role="presentation" cellpadding="0" cellspacing="0">${cta}</table></td></tr>
      <tr>
        <td style="padding:16px 28px 28px;border-top:1px solid #f1f5f9">
          <p style="color:#94a3b8;font-size:12px;margin:0">${escapeHtml(brandName)} • Security Awareness Training</p>
          ${footer}
        </td>
      </tr>
    </table>
  </div>`;
}

/** Tek bir e-posta gönderir. SMTP yoksa hata fırlatır. */
export async function sendMail(opts: {
  to: string;
  subject: string;
  html: string;
  branding?: Branding;
  attachments?: MailAttachment[];
}): Promise<void> {
  if (!isSmtpConfigured()) {
    throw new Error("SMTP not configured");
  }

  // Gönderen ADRESİ her zaman kimlik doğrulanmış kutu olmalı. Birçok sağlayıcı
  // (örn. Namecheap) hem "owned by user" kontrolü yapar (553) hem de From başlığı
  // ile envelope-from'un eşleşmesini ister (554). Bu yüzden adresi sabitliyoruz;
  // istenen göndericinin yalnızca GÖRÜNEN İSMİ kullanılır.
  const authAddress = (process.env.SMTP_USER || "").trim();
  const requested = (opts.branding?.emailFrom?.trim() || process.env.SMTP_FROM || authAddress).trim();
  const displayName = parseDisplayName(requested);
  const from = displayName ? `${displayName} <${authAddress}>` : authAddress;

  await getTransporter().sendMail({
    from,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    envelope: { from: authAddress, to: opts.to },
    attachments: opts.attachments?.map((a) => ({
      filename: a.filename,
      content: a.content,
      contentType: a.contentType,
    })),
  });
}

// "İsim <adres>" → "İsim" | "isim" → "isim" | "adres@x.com" → "" (sadece adres)
function parseDisplayName(input: string): string {
  const m = input.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  if (m) return m[1].trim();
  if (input.includes("@")) return ""; // çıplak adres → görünen isim yok
  return input.trim();
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function ensureProtocol(url: string): string {
  if (/^https?:\/\//.test(url)) return url;
  return `https://${url}`;
}

function resolveAppUrl(): string {
  if (process.env.NEXT_PUBLIC_BASE_URL) return ensureProtocol(process.env.NEXT_PUBLIC_BASE_URL);
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return ensureProtocol(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  if (process.env.VERCEL_BRANCH_URL) return ensureProtocol(process.env.VERCEL_BRANCH_URL);
  if (process.env.VERCEL_URL) return ensureProtocol(process.env.VERCEL_URL);
  return "http://localhost:3000";
}

export const APP_URL = resolveAppUrl();
