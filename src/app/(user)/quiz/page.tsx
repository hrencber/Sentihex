import { redirect } from "next/navigation";
import { getFreshSession } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import PhishingQuiz from "@/components/PhishingQuiz";
import { getQuizSettings } from "@/lib/phishing-quiz";
import type { Lang } from "@/lib/quiz";

export default async function QuizPage() {
  const session = await getFreshSession();
  if (!session) redirect("/login");

  const videoProgress = await prisma.videoProgress.findUnique({
    where: { userId: session.userId },
  });
  if (!videoProgress?.completed) redirect("/video");

  const language: Lang = session.language === "EN" ? "EN" : "TR";

  const lastAttempt = await prisma.phishingAttempt.findFirst({
    where: { userId: session.userId },
    orderBy: { completedAt: "desc" },
  });

  const { active: scenarios } = await getQuizSettings();

  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <PhishingQuiz
        scenarios={scenarios}
        language={language}
        attemptNo={(lastAttempt?.attemptNo ?? 0) + 1}
        recipient={{ name: session.name, email: session.email }}
      />
    </div>
  );
}
