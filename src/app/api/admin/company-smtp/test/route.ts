import { NextRequest, NextResponse } from "next/server";
import { authorizeApiFounder } from "@/lib/auth/authorization";
import { testCompanySmtpConnection } from "@/lib/actions/company-smtp";

export const maxDuration = 30;

/**
 * POST /api/admin/company-smtp/test
 *
 * Tests a company's SMTP connection and optionally sends a test email.
 * FOUNDER-only.
 *
 * Body: { companyId: string, testEmailAddress?: string }
 */
export async function POST(req: NextRequest) {
  const session = await authorizeApiFounder();
  if (session instanceof NextResponse) return session;

  const body = await req.json().catch(() => null);
  if (!body?.companyId) {
    return NextResponse.json({ error: "companyId is required" }, { status: 400 });
  }

  const result = await testCompanySmtpConnection(
    body.companyId,
    body.testEmailAddress
  );

  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({
    success: true,
    testedAt: result.data?.testedAt,
  });
}
