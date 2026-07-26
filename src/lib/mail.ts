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

const BRAND_FALLBACK = "OmniHex";

function resolveColor(branding?: Branding): string {
  const c = branding?.primaryColor?.trim();
  return c && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(c) ? c : "#2563eb";
}

/**
 * Renders a branded HTML email body with company identity in the header
 * (logo or company name), content, optional CTA button, and footer.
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
 */
export async function sendMail(opts: {
  to: string;
  subject: string;
  html: string;
  branding?: Branding;
  attachments?: MailAttachment[];
  fallbackPolicy?: FallbackPolicy;
  forceSystemSmtp?: boolean;
}): Promise<void> {
  const fallbackPolicy = opts.fallbackPolicy ?? "fallback";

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

      await transporter.sendMail({
        from,
        to: opts.to,
        subject: opts.subject,
        html: opts.html,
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

  await getSystemTransporter().sendMail({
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
