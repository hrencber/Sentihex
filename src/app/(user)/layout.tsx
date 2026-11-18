import { redirect } from "next/navigation";
import { getFreshSession } from "@/lib/current-user";
import AppShell, { type NavTraining } from "@/components/AppShell";
import { getPhishingSummary, getUserTrainings } from "@/lib/trainings";

export default async function UserLayout({ children }: { children: React.ReactNode }) {
  const session = await getFreshSession();

  if (!session) {
    redirect("/login");
  }

  // Sol paneldeki "Eğitimlerim" listesi: önce yerleşik Phishing eğitimi, sonra
  // kullanıcının departmanı + Genel'e atanmış (şirket dilinde, yayında) eğitimler.
  const [phishing, { trainings }] = await Promise.all([
    getPhishingSummary(session.userId),
    getUserTrainings(session.userId),
  ]);
  const navTrainings: NavTraining[] = [
    {
      id: "phishing",
      title: session.language === "EN" ? "Phishing Awareness" : "Phishing Farkındalık",
      href: "/dashboard",
      status: phishing.trainingStatus,
    },
    ...trainings.map((t) => ({ id: t.id, title: t.title, href: `/trainings/${t.id}`, status: t.status })),
  ];

  return (
    <AppShell session={session} trainings={navTrainings}>
      {children}
    </AppShell>
  );
}
