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

  const target = await prisma.user.findUnique({ where: { id }, select: { email: true, role: true } });
  if (!target) {
    return NextResponse.json({ error: "Kullanıcı bulunamadı." }, { status: 404 });
  }

  if (target.role === "FOUNDER") {
    const otherCount = await prisma.user.count({
      where: { role: "FOUNDER", id: { not: id } },
    });
    if (otherCount === 0) {
      return NextResponse.json(
        { error: "Son kurucu üye silinemez. Önce başka bir kurucu atayın." },
        { status: 409 }
      );
    }
  }

  await prisma.user.delete({ where: { id } });
  await logAuditAs(session, "user.delete", `Kullanıcı silindi: ${target.email ?? id}`);
  return NextResponse.json({ ok: true });
}
