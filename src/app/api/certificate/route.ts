import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { generateCertificatePdf, certificateFilename } from "@/lib/certificate";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [attempt, user] = await Promise.all([
    prisma.phishingAttempt.findFirst({
      where: { userId: session.userId, passed: true },
      orderBy: { completedAt: "desc" },
    }),
    prisma.user.findUnique({
      where: { id: session.userId },
      select: { name: true, company: { select: { name: true, primaryColor: true } } },
    }),
  ]);

  if (!attempt) return NextResponse.json({ error: "Eğitim tamamlanmamış" }, { status: 403 });

  const lang: "TR" | "EN" = session.language === "EN" ? "EN" : "TR";

  const pdf = generateCertificatePdf({
    name: user?.name ?? session.name,
    correct: attempt.correct,
    total: attempt.total,
    completedAt: new Date(attempt.completedAt),
    lang,
    brandName: user?.company?.name ?? null,
    primaryColor: user?.company?.primaryColor ?? null,
    certNo: attempt.id.slice(0, 16).toUpperCase(),
  });

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${certificateFilename(lang)}"`,
    },
  });
}
