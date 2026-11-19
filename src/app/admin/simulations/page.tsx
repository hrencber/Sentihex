import Link from "next/link";
import { ChevronRight, MailWarning } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/authorization";

// Simülasyonlar: simülasyon türlerinin listesi. Şimdilik yalnızca Phishing Simulation;
// ileride yeni türler (ör. SMS, vishing) buraya kart olarak eklenir.
export default async function AdminSimulationsPage() {
  const session = await requireAdmin();
  const ui = session.language === "EN" ? "EN" : "TR";

  const [campaignCount, targets] = await Promise.all([
    prisma.simulationCampaign.count({ where: { status: "sent" } }),
    prisma.simulationTarget.findMany({
      where: { sentAt: { not: null } },
      select: { clickedAt: true, submittedAt: true },
    }),
  ]);
  const sent = targets.length;
  const clicked = targets.filter((x) => x.clickedAt).length;
  const clickRate = sent ? Math.round((clicked / sent) * 100) : 0;

  const L =
    ui === "EN"
      ? {
          title: "Simulations",
          sub: "Choose a simulation type to view its results and manage its tests.",
          phishingTitle: "Phishing Simulation",
          phishingDesc: "Realistic phishing emails sent to employees; tracks opened, clicked and submitted form.",
          stats: `${campaignCount} sent · ${sent} emails · ${clickRate}% clicked`,
        }
      : {
          title: "Simülasyonlar",
          sub: "Sonuçlarını görmek ve testlerini yönetmek için bir simülasyon türü seçin.",
          phishingTitle: "Phishing Simülasyonu",
          phishingDesc: "Çalışanlara gerçekçi phishing e-postaları gönderilir; açma, tıklama ve form doldurma izlenir.",
          stats: `${campaignCount} gönderildi · ${sent} e-posta · %${clickRate} tıklama`,
        };

  const types = [
    {
      href: "/admin/simulations/phishing",
      title: L.phishingTitle,
      description: L.phishingDesc,
      stats: L.stats,
      icon: MailWarning,
    },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">{L.title}</h1>
        <p className="mt-1 text-slate-500">{L.sub}</p>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {types.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
          >
            <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
              <s.icon className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 group-hover:text-blue-700">{s.title}</p>
              <p className="mt-0.5 text-xs text-slate-500">{s.description}</p>
              <p className="mt-1.5 text-xs font-medium text-slate-600">{s.stats}</p>
            </div>
            <ChevronRight className="h-5 w-5 flex-shrink-0 text-slate-300 transition-colors group-hover:text-blue-500" />
          </Link>
        ))}
      </div>
    </div>
  );
}
