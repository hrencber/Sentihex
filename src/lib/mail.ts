import {
  type CompanySmtpConfig,
  type FallbackPolicy,
  resolveCompanySmtpConfig,
  createCompanyTransporter,
  resolveCompanyFrom,
  getSystemTransporter,
  isSystemSmtpConfigured,
  resolveSystemFrom,
} from "@/lib/smtp";

export type { FallbackPolicy } from "@/lib/smtp";

export type Branding = {
  companyName?: string | null;
  logoUrl?: string | null;
  primaryColor?: string | null;
  emailFrom?: string | null;
  companyId?: string | null;
};

export type MailAttachment = {
  filename: string;
  content: Buffer;
  contentType?: string;
};

/** Check if the platform-wide (system) SMTP is configured. */
export function isSmtpConfigured(): boolean {
  return isSystemSmtpConfigured();
}

const BRAND_FALLBACK = "Sentihex";

function resolveColor(branding?: Branding): string {
  const c = branding?.primaryColor?.trim();
  return c && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(c) ? c : "#19a5d3";
}

/**
 * Renders a branded HTML email body with company identity in the header
 * (logo or company name), content, optional CTA button, and footer.
 *
 * Returns { html, text } — a full HTML document with preheader and a
 * plain-text alternative for multipart/alternative MIME.
 */
export function renderBrandedEmail(opts: {
  branding?: Branding;
  heading: string;
  bodyHtml: string;
  preheader?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}): { html: string; text: string } {
  const { branding, heading, bodyHtml, preheader, ctaLabel, ctaUrl, footerNote } = opts;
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

  const preheaderDiv = preheader
    ? `<div style="display:none;font-size:1px;color:#fff8f3;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden">${escapeHtml(preheader)}</div>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0">
  ${preheaderDiv}
  <div style="background:#fff8f3;padding:28px 0;font-family:Poppins,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif">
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
        <td style="padding:16px 28px 28px;border-top:1px solid #f4eee9">
          <p style="color:#94a3b8;font-size:12px;margin:0">${escapeHtml(brandName)} • Security Awareness Training</p>
          ${footer}
        </td>
      </tr>
    </table>
  </div>
</body>
</html>`;

  const text = buildPlainText(heading, bodyHtml, ctaLabel, ctaUrl, brandName, footerNote);

  return { html, text };
}

/**
 * Send an email.
 *
 * Resolution order:
 *   1. If forceSystemSmtp or no companyId → use system SMTP.
 *   2. If companyId is set → try company SMTP.
 *   3. On company SMTP failure → fallback to system SMTP if policy allows.
 *
 * @param fallbackPolicy - "fallback" (default) allows silent fallback to system SMTP.
 *                         "fail" throws the error without fallback (used for simulations).
 * @param replyTo - Reply-To address for transactional emails.
 * @param autoSubmittedHeader - Set to "auto-generated" for transactional emails.
 *                              Do NOT set for phishing simulation emails.
 */
export async function sendMail(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string;
  branding?: Branding;
  attachments?: MailAttachment[];
  fallbackPolicy?: FallbackPolicy;
  forceSystemSmtp?: boolean;
  replyTo?: string;
  autoSubmittedHeader?: string;
}): Promise<void> {
  const fallbackPolicy = opts.fallbackPolicy ?? "fallback";

  enforceProductionUrlGuard();

  // --- Resolve company SMTP config if applicable ---
  let companyConfig: CompanySmtpConfig | null = null;
  if (!opts.forceSystemSmtp && opts.branding?.companyId) {
    try {
      companyConfig = await resolveCompanySmtpConfig(opts.branding.companyId);
    } catch (err) {
      console.error(`Failed to resolve company SMTP for ${opts.branding.companyId}:`, err);
      // Treat as no company config — will use system SMTP below
    }
  }

  // --- Attempt company SMTP ---
  if (companyConfig) {
    try {
      const transporter = createCompanyTransporter(companyConfig);
      const from = resolveCompanyFrom(companyConfig);

      const companyHeaders: Record<string, string> = {};
      if (opts.autoSubmittedHeader) {
        companyHeaders["Auto-Submitted"] = opts.autoSubmittedHeader;
        companyHeaders["X-Auto-Response-Suppress"] = "All";
      }

      // envelope.from (Return-Path) determines SPF alignment.
      // Use the authenticated SMTP identity when it is a valid email
      // (covers Gmail, M365, Zoho, PrivateEmail, etc.). Fall back to
      // the configured From address for providers that use non-email
      // usernames (e.g. API keys).
      const envelopeFrom = isValidEmail(companyConfig.auth.user)
        ? companyConfig.auth.user
        : companyConfig.fromEmail;

      await transporter.sendMail({
        from,
        to: opts.to,
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
        replyTo: opts.replyTo,
        headers: Object.keys(companyHeaders).length > 0 ? companyHeaders : undefined,
        envelope: { from: envelopeFrom, to: opts.to },
        attachments: opts.attachments?.map((a) => ({
          filename: a.filename,
          content: a.content,
          contentType: a.contentType,
        })),
      });

      return; // Success — done
    } catch (err) {
      if (fallbackPolicy === "fail") {
        throw err; // No fallback — bubble up the error
      }

      // Fallback to system SMTP
      console.error(
        `Company SMTP failed for company ${opts.branding?.companyId}, falling back to system SMTP:`,
        err
      );
    }
  }

  // --- System SMTP (default or fallback) ---
  if (!isSystemSmtpConfigured()) {
    if (companyConfig) {
      // Company SMTP was configured but failed, and system SMTP isn't available
      throw new Error("Company SMTP failed and system SMTP is not configured");
    }
    throw new Error("SMTP not configured");
  }

  const from = resolveSystemFrom(opts.branding);
  const authAddress = (process.env.SMTP_USER || "").trim();
  const envelopeFrom = isValidEmail(authAddress) ? authAddress : undefined;

  const systemHeaders: Record<string, string> = {};
  if (opts.autoSubmittedHeader) {
    systemHeaders["Auto-Submitted"] = opts.autoSubmittedHeader;
    systemHeaders["X-Auto-Response-Suppress"] = "All";
  }

  await getSystemTransporter().sendMail({
    from,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    text: opts.text,
    replyTo: opts.replyTo,
    headers: Object.keys(systemHeaders).length > 0 ? systemHeaders : undefined,
    envelope: { from: envelopeFrom, to: opts.to },
    attachments: opts.attachments?.map((a) => ({
      filename: a.filename,
      content: a.content,
      contentType: a.contentType,
    })),
  });
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Validate that a string is a plausible email address.
 * Used to decide the envelope sender: if the SMTP username is a valid
 * email it is used directly (most providers); otherwise we fall back
 * to the configured From address.
 */
function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

function ensureProtocol(url: string): string {
  if (/^https?:\/\//.test(url)) return url;
  return `https://${url}`;
}

/**
 * Convert HTML to plain text for multipart/alternative MIME emails.
 * Strips tags, converts block elements to line breaks, collapses whitespace.
 */
function htmlToPlainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Build plain-text version of a branded email from its component parts.
 */
function buildPlainText(
  heading: string,
  bodyHtml: string,
  ctaLabel?: string,
  ctaUrl?: string,
  brandName?: string,
  footerNote?: string
): string {
  const parts: string[] = [];
  parts.push(heading);
  parts.push("");
  parts.push(htmlToPlainText(bodyHtml));
  if (ctaLabel && ctaUrl) {
    parts.push("");
    parts.push(`${ctaLabel}: ${ctaUrl}`);
  }
  if (footerNote) {
    parts.push("");
    parts.push(footerNote);
  }
  parts.push("");
  parts.push(`${brandName || BRAND_FALLBACK} • Security Awareness Training`);
  return parts.join("\n");
}

/**
 * Guard against sending production emails with localhost URLs.
 * Warns (but does not block) when using a vercel.app domain.
 */
function enforceProductionUrlGuard(): void {
  if (process.env.NODE_ENV !== "production") return;
  const url = APP_URL;
  if (url.includes("localhost")) {
    throw new Error(
      `Cannot send email with APP_URL="${url}" in production. Set NEXT_PUBLIC_BASE_URL to a production domain.`
    );
  }
  if (url.includes("vercel.app")) {
    console.warn(
      `APP_URL="${url}" is a Vercel preview domain. For better deliverability, set NEXT_PUBLIC_BASE_URL to a custom domain.`
    );
  }
}

function resolveAppUrl(): string {
  if (process.env.NEXT_PUBLIC_BASE_URL) return ensureProtocol(process.env.NEXT_PUBLIC_BASE_URL);
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return ensureProtocol(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  if (process.env.VERCEL_BRANCH_URL) return ensureProtocol(process.env.VERCEL_BRANCH_URL);
  if (process.env.VERCEL_URL) return ensureProtocol(process.env.VERCEL_URL);
  return "http://localhost:3000";
}

export const APP_URL = resolveAppUrl();
