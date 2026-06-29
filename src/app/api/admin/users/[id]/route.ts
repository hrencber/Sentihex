import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAuditAs } from "@/lib/audit";
import { authorizeApiAdmin } from "@/lib/auth/authorization";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await authorizeApiAdmin();
  if (session instanceof NextResponse) return session;

  const { id } = await params;
  const target = await prisma.user.findUnique({ where: { id }, select: { email: true } });
  await prisma.user.delete({ where: { id } });
  await logAuditAs(session, "user.delete", `Kullanıcı silindi: ${target?.email ?? id}`);
  return NextResponse.json({ ok: true });
}
