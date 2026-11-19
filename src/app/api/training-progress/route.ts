import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { visibleTrainingWhere, VIDEO_COMPLETE_PCT } from "@/lib/trainings";

// Eğitim videosu izleme ilerlemesi. İstemci ~10 sn'de bir ve duraklat/kapanışta gönderir.
// İleri sarmayı engellemek için "izlenen en ileri nokta" (maxSec), son güncellemeden bu yana
// geçen gerçek süreden daha hızlı artamaz.
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { videoId?: string; positionSec?: number; maxSec?: number; durationSec?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const videoId = String(body.videoId ?? "");
  const position = Number(body.positionSec);
  const reportedMax = Number(body.maxSec);
  const clientDuration = Number(body.durationSec);
  if (!videoId || !Number.isFinite(position) || !Number.isFinite(reportedMax)) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  // Yetki: video, kullanıcının görebildiği bir eğitime ait mi?
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { departmentId: true, companyId: true },
  });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { where, videoWhere } = await visibleTrainingWhere(user);
  const video = await prisma.trainingVideo.findFirst({
    where: { id: videoId, ...videoWhere, training: where },
    select: { id: true, durationSec: true },
  });
  if (!video) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const duration =
    video.durationSec && video.durationSec > 0
      ? video.durationSec
      : Number.isFinite(clientDuration) && clientDuration > 0
        ? clientDuration
        : null;

  const existing = await prisma.trainingVideoProgress.findUnique({
    where: { userId_videoId: { userId: session.userId, videoId } },
  });
  const now = new Date();
  const prevMax = existing?.maxSec ?? 0;
  const elapsedSec = existing ? (now.getTime() - existing.updatedAt.getTime()) / 1000 : 0;
  // Oynatma hızı ≤2x + ağ gecikmesi payı
  const allowedMax = prevMax + elapsedSec * 2 + 15;
  let maxSec = Math.max(prevMax, Math.min(reportedMax, allowedMax));
  if (duration) maxSec = Math.min(maxSec, duration);
  const positionSec = Math.max(0, duration ? Math.min(position, duration) : position);

  const watchedPct = duration ? Math.min(100, (maxSec / duration) * 100) : existing?.watchedPct ?? 0;
  const completed = existing?.completed || watchedPct >= VIDEO_COMPLETE_PCT;

  const saved = await prisma.trainingVideoProgress.upsert({
    where: { userId_videoId: { userId: session.userId, videoId } },
    create: {
      userId: session.userId,
      videoId,
      positionSec,
      maxSec,
      watchedPct,
      completed,
      completedAt: completed ? now : null,
    },
    update: {
      positionSec,
      maxSec,
      watchedPct,
      completed,
      ...(completed && !existing?.completed ? { completedAt: now } : {}),
    },
  });

  // Süre DB'de yoksa (eski kayıt) istemciden gelenle doldur
  if (!video.durationSec && duration) {
    await prisma.trainingVideo.update({ where: { id: videoId }, data: { durationSec: Math.round(duration) } });
  }

  return NextResponse.json({
    watchedPct: saved.watchedPct,
    maxSec: saved.maxSec,
    completed: saved.completed,
    justCompleted: completed && !existing?.completed,
  });
}
