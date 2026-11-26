"use server";

import { prisma } from "@/lib/prisma";
import { assertFounder } from "@/lib/auth/authorization";
import { encrypt } from "@/lib/encryption";
import {
  resolveCompanySmtpConfig,
  createCompanyTransporter,
  resolveCompanyFrom,
} from "@/lib/smtp";
import { logAuditAs } from "@/lib/audit";
import { revalidatePath } from "next/cache";
import type { SmtpEncryption, SmtpAuthMethod } from "@/generated/prisma/client";

type ActionResult<T = void> = { error?: string } & (T extends void ? { success?: boolean } : { success?: boolean; data?: T });

// ---------------------------------------------------------------------------
// Read — returns non-sensitive SMTP config for a company
// ---------------------------------------------------------------------------

export async function getCompanySmtpConfig(
  companyId: string
): Promise<ActionResult<{
  host: string;
  port: number;
  username: string;
  encryption: SmtpEncryption;
  authMethod: SmtpAuthMethod;
  fromName: string | null;
  fromEmail: string;
  enabled: boolean;
  testedAt: string | null;
  testResult: string | null;
  hasPassword: boolean;
}>> {
  await assertFounder();
  if (!companyId) return { error: "Company ID is required" };

  const record = await prisma.companySmtp.findUnique({
    where: { companyId },
    select: {
      smtpHost: true,
      smtpPort: true,
      smtpUsername: true,
      smtpEncryption: true,
      smtpAuthMethod: true,
      smtpFromName: true,
      smtpFromEmail: true,
      smtpEnabled: true,
      smtpTestedAt: true,
      smtpTestResult: true,
      smtpPassword: true,
    },
  });

  if (!record) {
    return { success: true, data: undefined as unknown as never };
  }

  return {
    success: true,
    data: {
      host: record.smtpHost,
      port: record.smtpPort,
      username: record.smtpUsername,
      encryption: record.smtpEncryption,
      authMethod: record.smtpAuthMethod,
      fromName: record.smtpFromName,
      fromEmail: record.smtpFromEmail,
      enabled: record.smtpEnabled,
      testedAt: record.smtpTestedAt?.toISOString() ?? null,
      testResult: record.smtpTestResult,
      hasPassword: !!record.smtpPassword,
    },
  };
}

// ---------------------------------------------------------------------------
// Save — create or update SMTP config for a company
// ---------------------------------------------------------------------------

export async function saveCompanySmtpConfig(
  companyId: string,
  data: {
    host: string;
    port: number;
    username: string;
    password?: string; // only sent when changing
    encryption: SmtpEncryption;
    authMethod: SmtpAuthMethod;
    fromName?: string | null;
    fromEmail: string;
    enabled: boolean;
  }
): Promise<ActionResult> {
  const actor = await assertFounder();
  if (!companyId) return { error: "Company ID is required" };

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true, name: true },
  });
  if (!company) return { error: "Company not found" };

  // Validate required fields
  if (!data.host?.trim()) return { error: "SMTP host is required" };
  if (!data.username?.trim()) return { error: "SMTP username is required" };
  if (!data.fromEmail?.trim()) return { error: "Sender email is required" };
  if (data.port < 1 || data.port > 65535) return { error: "Invalid port number" };

  const existing = await prisma.companySmtp.findUnique({
    where: { companyId },
    select: { smtpPassword: true },
  });

  // If password is provided, encrypt it; otherwise keep the existing one
  let encryptedPassword: string;
  if (data.password && data.password.trim()) {
    encryptedPassword = encrypt(data.password);
  } else if (existing?.smtpPassword) {
    encryptedPassword = existing.smtpPassword;
  } else {
    return { error: "SMTP password is required" };
  }

  const payload = {
    smtpHost: data.host.trim(),
    smtpPort: data.port,
    smtpUsername: data.username.trim(),
    smtpPassword: encryptedPassword,
    smtpEncryption: data.encryption,
    smtpAuthMethod: data.authMethod,
    smtpFromName: data.fromName?.trim() || null,
    smtpFromEmail: data.fromEmail.trim(),
    smtpEnabled: data.enabled,
    // Clear test status when config changes
    smtpTestedAt: null,
    smtpTestResult: null,
  };

  if (existing) {
    await prisma.companySmtp.update({
      where: { companyId },
      data: payload,
    });
  } else {
    await prisma.companySmtp.create({
      data: { companyId, ...payload },
    });
  }

  await logAuditAs(
    actor,
    existing ? "company.smtp_updated" : "company.smtp_created",
    `SMTP config ${existing ? "updated" : "created"} for "${company.name}"`
  );

  revalidatePath(`/admin/companies/${companyId}/smtp`);
  revalidatePath("/admin/companies");
  return { success: true };
}

// ---------------------------------------------------------------------------
// Toggle — enable or disable company SMTP
// ---------------------------------------------------------------------------

export async function toggleCompanySmtp(
  companyId: string,
  enabled: boolean
): Promise<ActionResult> {
  const actor = await assertFounder();
  if (!companyId) return { error: "Company ID is required" };

  const record = await prisma.companySmtp.findUnique({
    where: { companyId },
    select: { smtpEnabled: true, smtpPassword: true },
  });

  if (!record) {
    return { error: "No SMTP configuration found. Save settings first." };
  }

  // Can't enable without a password
  if (enabled && !record.smtpPassword) {
    return { error: "Cannot enable: no password configured." };
  }

  await prisma.companySmtp.update({
    where: { companyId },
    data: { smtpEnabled: enabled },
  });

  await logAuditAs(
    actor,
    enabled ? "company.smtp_enabled" : "company.smtp_disabled",
    `SMTP ${enabled ? "enabled" : "disabled"} for company`
  );

  revalidatePath(`/admin/companies/${companyId}/smtp`);
  revalidatePath("/admin/companies");
  return { success: true };
}

// ---------------------------------------------------------------------------
// Delete — remove SMTP config entirely
// ---------------------------------------------------------------------------

export async function deleteCompanySmtpConfig(
  companyId: string
): Promise<ActionResult> {
  const actor = await assertFounder();
  if (!companyId) return { error: "Company ID is required" };

  const record = await prisma.companySmtp.findUnique({
    where: { companyId },
    select: { id: true },
  });

  if (!record) {
    return { error: "No SMTP configuration found." };
  }

  await prisma.companySmtp.delete({ where: { companyId } });

  await logAuditAs(actor, "company.smtp_deleted", "SMTP config deleted for company");

  revalidatePath(`/admin/companies/${companyId}/smtp`);
  revalidatePath("/admin/companies");
  return { success: true };
}

// ---------------------------------------------------------------------------
// Test — verify SMTP connection and send a test email
// ---------------------------------------------------------------------------

export async function testCompanySmtpConnection(
  companyId: string,
  testEmailAddress?: string
): Promise<ActionResult<{ testedAt: string }>> {
  const actor = await assertFounder();
  if (!companyId) return { error: "Company ID is required" };

  try {
    const config = await resolveCompanySmtpConfig(companyId);
    if (!config) {
      return { error: "No SMTP configuration found or SMTP is disabled." };
    }

    const transporter = createCompanyTransporter(config);

    // Step 1: Verify connection + auth
    await transporter.verify();

    // Step 2: Send test email if address provided
    if (testEmailAddress) {
      const from = resolveCompanyFrom(config);
      await transporter.sendMail({
        from,
        to: testEmailAddress,
        subject: "Sentihex — SMTP Connection Test",
        html: `
          <div style="font-family:Poppins,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:20px">
            <h2 style="color:#16a34a">SMTP Connection Successful</h2>
            <p>This is a test email from Sentihex. Your company SMTP configuration is working correctly.</p>
            <p style="color:#64748b;font-size:13px">Sent at: ${new Date().toISOString()}</p>
          </div>
        `,
      });
    }

    const testedAt = new Date();

    await prisma.companySmtp.update({
      where: { companyId },
      data: {
        smtpTestedAt: testedAt,
        smtpTestResult: "ok",
      },
    });

    await logAuditAs(actor, "company.smtp_test", `SMTP connection test passed`);

    revalidatePath(`/admin/companies/${companyId}/smtp`);
    return { success: true, data: { testedAt: testedAt.toISOString() } };
  } catch (err) {
    const rawMessage = err instanceof Error ? err.message : String(err);
    // Sanitize error for client — strip credential-bearing details
    const errorMessage = sanitizeSmtpError(rawMessage);

    // Record the failed test (sanitized)
    await prisma.companySmtp.update({
      where: { companyId },
      data: {
        smtpTestedAt: new Date(),
        smtpTestResult: errorMessage,
      },
    }).catch(() => {
      // Config might not exist — ignore
    });

    // Audit log with sanitized message (no credentials)
    await logAuditAs(actor, "company.smtp_test", `SMTP test failed: ${errorMessage}`);

    revalidatePath(`/admin/companies/${companyId}/smtp`);
    return { error: `Connection test failed: ${errorMessage}` };
  }
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Sanitize SMTP error messages to avoid leaking credentials or internal details.
 * Nodemailer errors often include host, port, username, and sometimes password.
 */
function sanitizeSmtpError(message: string): string {
  return message
    // Strip "Invalid login: ..." credential-bearing details
    .replace(/Invalid login:\s*\d{3}[\s\S]*/i, "Authentication failed — check username and password")
    // Strip "connect ECONNREFUSED ..." host:port details
    .replace(/connect ECONNREFUSED\s+\S+:\S+/i, "Connection refused — check host and port")
    // Strip "getaddrinfo ENOTFOUND ..." DNS details
    .replace(/getaddrinfo ENOTFOUND\s+\S+/i, "DNS resolution failed — check SMTP host")
    // Strip any embedded passwords (common in nodemailer errors)
    .replace(/password[=:]\s*\S+/gi, "password=***")
    // General cleanup: truncate long messages
    .slice(0, 200);
}
