import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getFreshSession } from "@/lib/current-user";
import { ArrowLeft, Send, Eye, MousePointerClick, KeyRound, Users } from "lucide-react";

export const dynamic = "force-dynamic";

const T = {
  TR: {
    back: "Kampanyalara Dön",
    targets: "Hedef",
    sent: "Gönderildi",
    opened: "Açıldı",
    clicked: "Tıklandı",
    submitted: "Form Doldurdu",
    cols: ["Çalışan", "E-posta", "Gönderildi", "Açıldı", "Tıklandı", "Form"],
    notSent: "Bu kampanya henüz gönderilmedi.",
    locale: "tr-TR",
    dash: "—",
  },
  EN: {
    back: "Back to Campaigns",
    targets: "Targets",
    sent: "Sent",
    opened: "Opened",
    clicked: "Clicked",
    submitted: "Submitted Form",
    cols: ["Employee", "Email", "Sent", "Opened", "Clicked", "Form"],
    notSent: "This campaign has not been sent yet.",
    locale: "en-US",
    dash: "—",
  },
} as const;

export default async function SimDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getFreshSession();
  if (!session || session.role !== "ADMIN") redirect("/login");

  const lang = session.language === "EN" ? "EN" : "TR";
  const t = T[lang];
  const { id } = await params;

  const campaign = await prisma.simulationCampaign.findUnique({
    where: { id },
    include: {
      company: { select: { name: true } },
      targets: {
        include: { user: { select: { name: true, email: true } } },
        orderBy: { submittedAt: { sort: "desc", nulls: "last" } },
      },
    },
  });

  if (!campaign) notFound();

  const total = campaign.targets.length;
  const sent = campaign.targets.filter((x) => x.sentAt).length;
  const opened = campaign.targets.filter((x) => x.openedAt).length;
  const clicked = campaign.targets.filter((x) => x.clickedAt).length;
  const submitted = campaign.targets.filter((x) => x.submittedAt).length;

  const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);
  const fmt = (d: Date | null) =>
    d
      ? new Date(d).toLocaleString(t.locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
      : t.dash;

  const stats = [
    { label: t.targets, value: total, icon: Users, color: "text-slate-600", bg: "bg-slate-100" },
    { label: t.sent, value: sent, icon: Send, color: "text-blue-600", bg: "bg-blue-100" },
    { label: t.opened, value: `${opened} (%${pct(opened)})`, icon: Eye, color: "text-amber-600", bg: "bg-amber-100" },
    { label: t.clicked, value: `${clicked} (%${pct(clicked)})`, icon: MousePointerClick, color: "text-orange-600", bg: "bg-orange-100" },
    { label: t.submitted, value: `${submitted} (%${pct(submitted)})`, icon: KeyRound, color: "text-red-600", bg: "bg-red-100" },
  ];

  return (
    <div className="p-8">
      <Link
        href="/admin/simulations"
        className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.back}
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">{campaign.name}</h1>
        <p className="mt-1 text-slate-500">
          {campaign.company.name} · {campaign.subject}
        </p>
      </div>

      {/* Funnel cards */}
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className={`mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg ${s.bg}`}>
              <s.icon className={`h-5 w-5 ${s.color}`} />
            </div>
            <p className="text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="mt-0.5 text-sm text-slate-500">{s.label}</p>
          </div>
        ))}
      </div>

      {sent === 0 && (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          {t.notSent}
        </p>
      )}

      {/* Per-user table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[760px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              {t.cols.map((c) => (
                <th key={c} className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {campaign.targets.map((tg) => (
              <tr key={tg.id} className={`hover:bg-slate-50 ${tg.submittedAt ? "bg-red-50/40" : ""}`}>
                <td className="px-5 py-3 text-sm font-medium text-slate-900">{tg.user.name}</td>
                <td className="px-5 py-3 text-sm text-slate-500">{tg.user.email}</td>
                <td className="px-5 py-3 text-sm text-slate-500">{fmt(tg.sentAt)}</td>
                <td className="px-5 py-3 text-sm text-amber-600">{fmt(tg.openedAt)}</td>
                <td className="px-5 py-3 text-sm text-orange-600">{fmt(tg.clickedAt)}</td>
                <td className="px-5 py-3 text-sm font-medium text-red-600">{fmt(tg.submittedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
