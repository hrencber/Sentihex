import { prisma } from "@/lib/prisma";
import { getFreshSession } from "@/lib/current-user";
import { getT } from "@/lib/i18n";
import SimulationsManager from "./SimulationsManager";

export const dynamic = "force-dynamic";

export default async function AdminSimulationsPage() {
  const session = await getFreshSession();
  const lang = session?.language === "EN" ? "EN" : "TR";
  const t = getT(lang);

  const [campaigns, companies] = await Promise.all([
    prisma.simulationCampaign.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        company: { select: { name: true } },
        targets: {
          select: { sentAt: true, openedAt: true, clickedAt: true, submittedAt: true },
        },
      },
    }),
    prisma.company.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  const rows = campaigns.map((c) => {
    const total = c.targets.length;
    const sent = c.targets.filter((x) => x.sentAt).length;
    const opened = c.targets.filter((x) => x.openedAt).length;
    const clicked = c.targets.filter((x) => x.clickedAt).length;
    const submitted = c.targets.filter((x) => x.submittedAt).length;
    return {
      id: c.id,
      name: c.name,
      companyName: c.company.name,
      status: c.status,
      total,
      sent,
      opened,
      clicked,
      submitted,
    };
  });

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          {lang === "EN" ? "Phishing Simulation" : "Phishing Simülasyonu"}
        </h1>
        <p className="text-slate-500 mt-1">
          {lang === "EN"
            ? "Send real phishing tests and track every step: opened, clicked, submitted."
            : "Gerçek phishing testleri gönderin ve her adımı izleyin: açma, tıklama, form doldurma."}
        </p>
      </div>

      <SimulationsManager campaigns={rows} companies={companies} lang={lang} />
    </div>
  );
}
