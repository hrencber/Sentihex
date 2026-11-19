import { redirect } from "next/navigation";
import { getFreshSession } from "@/lib/current-user";
import VideoPlayer from "@/components/VideoPlayer";
import { prisma } from "@/lib/prisma";
import { getT, toLang } from "@/lib/i18n";
import { phishingVideoSrc } from "@/lib/builtin-training";

export default async function VideoPage() {
  const session = await getFreshSession();
  if (!session) redirect("/login");

  const t = getT(session.language);

  const lang = toLang(session.language);
  const [progress, src] = await Promise.all([
    prisma.videoProgress.findUnique({ where: { userId: session.userId } }),
    phishingVideoSrc(lang === "EN" ? "EN" : "TR"),
  ]);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">{t.videoPageTitle}</h1>
        <p className="text-slate-500 mt-1">{t.videoPageSubtitle}</p>
      </div>

      <VideoPlayer
        alreadyCompleted={progress?.completed ?? false}
        lang={lang}
        src={src}
      />

      <div className="mt-6 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <h3 className="text-slate-900 font-medium mb-2">{t.videoLearnTitle}</h3>
        <ul className="text-slate-600 text-sm space-y-1 list-disc list-inside">
          {t.videoLearn.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      </div>
    </main>
  );
}
