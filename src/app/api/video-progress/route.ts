import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

// Videonun tamamı izlenmeli (%100). İstemci, video bittiğinde tam 100 gönderir.
const COMPLETION_THRESHOLD = 100;

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { watchedPct } = await req.json();
  if (typeof watchedPct !== "number") {
    return NextResponse.json({ error: "Invalid data" }, { status: 400 });
  }

  // Tamamlanmış video tekrar izlenirken ilerleme ve tamamlanma GERİ GİTMEZ
  const existing = await prisma.videoProgress.findUnique({
    where: { userId: session.userId },
    select: { completed: true, watchedPct: true },
  });
  if (existing?.completed) {
    return NextResponse.json({ ok: true, completed: true });
  }

  const completed = watchedPct >= COMPLETION_THRESHOLD;

  await prisma.videoProgress.upsert({
    where: { userId: session.userId },
    update: {
      watchedPct: Math.max(watchedPct, existing?.watchedPct ?? 0),
      completed,
      ...(completed ? { completedAt: new Date() } : {}),
    },
    create: {
      userId: session.userId,
      watchedPct,
      completed,
      startedAt: new Date(), // ilk etkileşim — tamamlanma süresi metriği için
      ...(completed ? { completedAt: new Date() } : {}),
    },
  });

  return NextResponse.json({ ok: true, completed });
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const progress = await prisma.videoProgress.findUnique({
    where: { userId: session.userId },
  });

  return NextResponse.json(progress ?? { watchedPct: 0, completed: false });
}
