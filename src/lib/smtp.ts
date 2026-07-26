import nodemailer from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";
import type { SmtpAuthMethod } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { decrypt } from "@/lib/encryption";

export type FallbackPolicy = "fallback" | "fail";

export interface CompanySmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  authMethod: SmtpAuthMethod;
  auth: { user: string; pass: string };
  fromEmail: string;
  fromName: string | null;
}

let cachedSystemTransporter: nodemailer.Transporter | null = null;

/**
 * System-wide SMTP transporter (from environment variables).
 * Cached for the lifetime of the server process.
 *
 * Supports optional DKIM signing via DKIM_DOMAIN, DKIM_KEY_SELECTOR, and
 * DKIM_PRIVATE_KEY environment variables. When all three are set, outbound
 * emails are DKIM-signed — significantly improving deliverability with
 * Microsoft 365, Gmail, and Yahoo.
 */
export function getSystemTransporter(): nodemailer.Transporter {
  if (cachedSystemTransporter) return cachedSystemTransporter;

  if (!isSystemSmtpConfigured()) {
    throw new Error("System SMTP is not configured (missing SMTP_HOST, SMTP_USER, or SMTP_PASS)");
  }

  const dkimDomain = process.env.DKIM_DOMAIN;
  const dkimKeySelector = process.env.DKIM_KEY_SELECTOR;
  const dkimPrivateKey = process.env.DKIM_PRIVATE_KEY;

  cachedSystemTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || "587"),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    ...(dkimDomain && dkimKeySelector && dkimPrivateKey
      ? {
          dkim: {
            domainName: dkimDomain,
            keySelector: dkimKeySelector,
            privateKey: dkimPrivateKey,
          },
        }
      : {}),
  });

  return cachedSystemTransporter;
}

export function isSystemSmtpConfigured(): boolean {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

/**
 * Check if email sending is available — either via system SMTP or company SMTP.
 * Used by callers that gate email sending (e.g. "isSmtpConfigured()" checks).
 */
export async function isSmtpAvailable(companyId?: string | null): Promise<boolean> {
  if (isSystemSmtpConfigured()) return true;
  if (!companyId) return false;

  try {
    const record = await prisma.companySmtp.findUnique({
      where: { companyId },
      select: { smtpEnabled: true },
    });
    return !!record?.smtpEnabled;
  } catch {
    return false;
  }
}

/**
 * Resolve the system SMTP 'from' address.
 * Mimics the current logic in sendMail(): use branding display name + auth address.
 */
export function resolveSystemFrom(branding?: { emailFrom?: string | null }): string {
  const authAddress = (process.env.SMTP_USER || "").trim();
  const requested = (branding?.emailFrom?.trim() || process.env.SMTP_FROM || authAddress).trim();
  const displayName = sanitizeHeaderValue(parseDisplayName(requested));
  return displayName ? `${displayName} <${authAddress}>` : authAddress;
}

/**
 * Fetch and decrypt a company's SMTP configuration from the database.
 * Returns null if the company has no SMTP config or it's disabled.
 */
export async function resolveCompanySmtpConfig(
  companyId: string
): Promise<CompanySmtpConfig | null> {
  const record = await prisma.companySmtp.findUnique({
    where: { companyId },
    select: {
      smtpHost: true,
      smtpPort: true,
      smtpUsername: true,
      smtpPassword: true,
      smtpEncryption: true,
      smtpAuthMethod: true,
      smtpFromName: true,
      smtpFromEmail: true,
      smtpEnabled: true,
    },
  });

  if (!record || !record.smtpEnabled) return null;

  const decryptedPass = decrypt(record.smtpPassword);

  return {
    host: record.smtpHost,
    port: record.smtpPort,
    secure: record.smtpEncryption === "SSL",
    authMethod: record.smtpAuthMethod,
    auth: { user: record.smtpUsername, pass: decryptedPass },
    fromEmail: record.smtpFromEmail,
    fromName: record.smtpFromName,
  };
}

/**
 * Create a nodemailer transporter for a specific company's SMTP config.
 * Each call creates a new transporter — lightweight, no pooling needed at current scale.
 */
export function createCompanyTransporter(config: CompanySmtpConfig): nodemailer.Transporter {
  const transportOptions: SMTPTransport.Options = {
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: config.authMethod === "PASSWORD" ? config.auth : undefined,
    // TLS (port 587 implicit): requireTLS ensures the connection is encrypted.
    // SSL (port 465): secure: true handles it.
    // STARTTLS: nodemailer handles opportunistic upgrade with secure: false.
    requireTLS: config.secure === false && config.port === 587,
    connectionTimeout: 10_000,
    socketTimeout: 30_000,
  };

  return nodemailer.createTransport(transportOptions);
}

/**
 * Build a nodemailer 'from' address from company SMTP config.
 * If fromName is provided: "Name <email>"
 * Otherwise: bare email address
 */
export function resolveCompanyFrom(config: CompanySmtpConfig): string {
  const safeName = sanitizeHeaderValue(config.fromName);
  return safeName ? `${safeName} <${config.fromEmail}>` : config.fromEmail;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function parseDisplayName(input: string): string {
  const m = input.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  if (m) return m[1].trim();
  if (input.includes("@")) return "";
  return input.trim();
}

/**
 * Sanitize a value used in email headers (e.g. display name in From: header).
 * Strips CR/LF characters to prevent SMTP header injection attacks.
 */
function sanitizeHeaderValue(value: string | null | undefined): string | null {
  if (!value) return null;
  const sanitized = value.replace(/[\r\n]/g, "").trim();
  return sanitized.length > 0 ? sanitized : null;
}
