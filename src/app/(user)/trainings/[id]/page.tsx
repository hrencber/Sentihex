import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock, PlayCircle } from "lucide-react";
import { getFreshSession } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { signedVideoUrl } from "@/lib/blob";
import { formatMinutes, summarizeVideos, visibleTrainingWhere } from "@/lib/trainings";
import TrainingPlayer from "@/components/TrainingPlayer";

export default async function TrainingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getFreshSession();
  if (!session) redirect("/login");
  const ui = session.language === "EN" ? "EN" : "TR";
  const { id } = await params;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { departmentId: true, companyId: true },
  });
  if (!user) redirect("/login");

  // Yetki: yalnızca kullanıcının görebileceği (departman + Genel, şirket dili, yayında) eğitim
  const { where } = await visibleTrainingWhere(user);
  const training = await prisma.training.findFirst({
    where: { id, ...where },
    include: {
      videos: {
        orderBy: { sortOrder: "asc" },
        include: { progress: { where: { userId: session.userId } } },
      },
    },
  });
  if (!training) notFound();

  const summary = summarizeVideos(training.videos);
  const videos = await Promise.all(
    training.videos.map(async (v) => {
      const p = v.progress[0];
      return {
        id: v.id,
        title: v.title,
        url: await signedVideoUrl(v.blobPathname).catch(() => null),
        durationSec: v.durationSec,
        positionSec: p?.positionSec ?? 0,
        maxSec: p?.maxSec ?? 0,
        watchedPct: p?.watchedPct ?? 0,
        completed: p?.completed ?? false,
      };
    })
  );
  const totalSec = training.videos.reduce((a, v) => a + (v.durationSec ?? 0), 0);
  const dateStr = training.dueDate?.toLocaleDateString(ui === "EN" ? "en-GB" : "tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <Link
        href="/trainings"
        className="mb-5 inline-flex items-center gap-2 text-sm text-slate-500 transition-colors hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        {ui === "EN" ? "My Trainings" : "Eğitimlerim"}
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">{training.title}</h1>
        {training.description && <p className="mt-1 max-w-3xl text-slate-500">{training.description}</p>}
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <PlayCircle className="h-4 w-4" />
            {videos.length} video
          </span>
          {totalSec > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              {formatMinutes(totalSec, ui)}
            </span>
          )}
          {dateStr && (
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4" />
              {ui === "EN" ? "Due" : "Son tarih"}: {dateStr}
            </span>
          )}
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
            {training.mandatory ? (ui === "EN" ? "Mandatory" : "Zorunlu") : ui === "EN" ? "Optional" : "İsteğe bağlı"}
          </span>
        </div>
      </div>

      <TrainingPlayer videos={videos} initialVideoId={summary.resumeVideoId} ui={ui} />
    </main>
  );
}
