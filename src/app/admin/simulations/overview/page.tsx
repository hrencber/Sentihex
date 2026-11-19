import Link from "next/link";
import { Eye, FileWarning, KeyRound, Mail, MousePointerClick, Send, ShieldAlert, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/authorization";
import { getT } from "@/lib/i18n";
import { getUserStatus } from "@/lib/user-status";
import { computeRiskScore } from "@/lib/risk";
import CompanyFilterSelect from "../../CompanyFilterSelect";

// Simülasyonlar > Genel bakış: phishing testlerinin sonuçları ve çalışan risk skoru.
// Sağ üstteki şirket filtresi tüm verileri o şirkete daraltır.
export default async function SimulationsOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ company?: string }>;
}) {
  const [session, { company }] = await Promise.all([requireAdmin(), searchParams]);
  const t = getT(session.language);
  const ui = session.language === "EN" ? "EN" : "TR";
  const companyId = company || null;

  const [companies, users, campaigns] = await Promise.all([
    prisma.company.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.user.findMany({
      where: { role: "USER", isActive: true, ...(companyId ? { companyId } : {}) },
      include: {
        videoProgress: { select: { watchedPct: true, completed: true } },
        phishingAttempts: {
          // Daha önce geçtiyse tekrar denemedeki başarısızlık durumu bozmaz
          orderBy: [{ passed: "desc" }, { completedAt: "desc" }],
          take: 1,
          select: { passed: true, correct: true, total: true, attemptNo: true },
        },
      },
    }),
    prisma.simulationCampaign.findMany({
      where: { status: "sent", ...(companyId ? { companyId } : {}) },
      orderBy: { sentAt: "desc" },
      include: {
        company: { select: { name: true } },
        targets: { select: { userId: true, sentAt: true, openedAt: true, clickedAt: true, submittedAt: true } },
      },
    }),
  ]);

  // ── Risk skoru (Phishing Awareness eğitimi tamamlama durumuna göre) ──
  const riskDist = { low: 0, medium: 0, high: 0 };
  let riskSum = 0;
  for (const u of users) {
    const a = u.phishingAttempts[0];
    const r = computeRiskScore({
      status: getUserStatus(u),
      correct: a?.correct ?? null,
      total: a?.total ?? null,
      attemptCount: a?.attemptNo ?? 0,
    });
    riskSum += r.score;
    riskDist[r.level]++;
  }
  const avgRisk = users.length ? Math.round(riskSum / users.length) : 0;
  const avgRiskColor = avgRisk >= 70 ? "text-green-600" : avgRisk >= 40 ? "text-amber-600" : "text-red-600";

  // ── Simülasyon hunisi ──
  const targets = campaigns.flatMap((c) => c.targets);
  const sent = targets.filter((x) => x.sentAt).length;
  const opened = targets.filter((x) => x.openedAt).length;
  const clicked = targets.filter((x) => x.clickedAt).length;
  const submitted = targets.filter((x) => x.submittedAt).length;
  const reached = new Set(targets.filter((x) => x.sentAt).map((x) => x.userId)).size;
  const riskyPeople = new Set(targets.filter((x) => x.clickedAt || x.submittedAt).map((x) => x.userId)).size;
  const pct = (v: number, of: number) => (of > 0 ? Math.round((v / of) * 100) : 0);

  const L =
    ui === "EN"
      ? {
          title: "Simulations",
          sub: "Phishing test results and employee risk overview",
          targets: "Targets",
          sentCard: "Sent",
          openedCard: "Opened",
          clickedCard: "Clicked",
          submittedCard: "Submitted Form",
          cardsNote: (tests: number, emp: number, tested: number, risky: number) =>
            `${tests} tests sent · ${emp} employees · ${tested} tested · ${risky} clicked or submitted`,
          employees: "Employees",
          tests: "Tests sent",
          reached: "Employees tested",
          risky: "Clicked or submitted",
          funnel: "Phishing test funnel",
          funnelSub: "All sent tests combined",
          sentL: "Emails sent",
          openedL: "Opened / read",
          clickedL: "Clicked the link",
          submittedL: "Submitted the form",
          openedNote: "Opens are measured with a tracking pixel; some mail apps block images, so the real number can be higher.",
          recent: "Recent tests",
          none: "No phishing test has been sent yet.",
          cols: ["Test", "Company", "Sent", "Opened", "Clicked", "Form"],
          allTests: "All phishing tests →",
          of: "of sent",
        }
      : {
          title: "Simülasyonlar",
          sub: "Phishing testi sonuçları ve çalışan risk durumu",
          targets: "Hedef",
          sentCard: "Gönderildi",
          openedCard: "Açıldı",
          clickedCard: "Tıklandı",
          submittedCard: "Form Doldurdu",
          cardsNote: (tests: number, emp: number, tested: number, risky: number) =>
            `${tests} test gönderildi · ${emp} çalışan · ${tested} test edilen · ${risky} tıklayan/form dolduran`,
          employees: "Çalışan",
          tests: "Gönderilen test",
          reached: "Test edilen çalışan",
          risky: "Tıklayan / form dolduran",
          funnel: "Phishing testi hunisi",
          funnelSub: "Gönderilen tüm testlerin toplamı",
          sentL: "Gönderilen mail",
          openedL: "Açılan / okunan",
          clickedL: "Linke tıklayan",
          submittedL: "Formu dolduran",
          openedNote: "Açılma takip pikseliyle ölçülür; bazı e-posta uygulamaları görselleri engellediği için gerçek sayı daha yüksek olabilir.",
          recent: "Son testler",
          none: "Henüz gönderilmiş bir phishing testi yok.",
          cols: ["Test", "Şirket", "Gönderildi", "Açıldı", "Tıklandı", "Form"],
          allTests: "Tüm phishing testleri →",
          of: "gönderilenin",
        };

  // Simülasyon detay sayfasındaki kartlarla aynı: yüzdeler hedef sayısına göre
  const totalTargets = targets.length;
  const ofTargets = (n: number) => pct(n, totalTargets);
  const cards = [
    { label: L.targets, value: String(totalTargets), icon: Users, color: "text-slate-600", bg: "bg-slate-100" },
    { label: L.sentCard, value: String(sent), icon: Send, color: "text-blue-600", bg: "bg-blue-100" },
    { label: L.openedCard, value: `${opened} (%${ofTargets(opened)})`, icon: Eye, color: "text-amber-600", bg: "bg-amber-100" },
    { label: L.clickedCard, value: `${clicked} (%${ofTargets(clicked)})`, icon: MousePointerClick, color: "text-orange-600", bg: "bg-orange-100" },
    { label: L.submittedCard, value: `${submitted} (%${ofTargets(submitted)})`, icon: KeyRound, color: "text-red-600", bg: "bg-red-100" },
  ];
  const funnel = [
    { label: L.sentL, value: sent, icon: Mail, bar: "bg-blue-500" },
    { label: L.openedL, value: opened, icon: Eye, bar: "bg-sky-500" },
    { label: L.clickedL, value: clicked, icon: MousePointerClick, bar: "bg-amber-500" },
    { label: L.submittedL, value: submitted, icon: FileWarning, bar: "bg-red-500" },
  ];

  return (
    <div className="p-8">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{L.title}</h1>
          <p className="mt-1 text-slate-500">{L.sub}</p>
        </div>
        {companies.length > 0 && (
          <CompanyFilterSelect
            companies={companies}
            value={companyId ?? "all"}
            allLabel={t.adminAllCompanies}
            basePath="/admin/simulations/overview"
          />
        )}
      </div>

      <div className="mb-2 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className={`mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg ${c.bg}`}>
              <c.icon className={`h-5 w-5 ${c.color}`} />
            </div>
            <p className="text-2xl font-bold text-slate-900">{c.value}</p>
            <p className="mt-0.5 text-sm text-slate-500">{c.label}</p>
          </div>
        ))}
      </div>
      <p className="mb-8 text-xs text-slate-400">
        {L.cardsNote(campaigns.length, users.length, reached, riskyPeople)}
      </p>

      {/* Risk skoru */}
      <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="flex items-center gap-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50">
            <ShieldAlert className={`h-7 w-7 ${avgRiskColor}`} />
          </div>
          <div>
            <p className="text-sm text-slate-500">{t.adminRiskTitle}</p>
            <p className={`text-4xl font-bold ${avgRiskColor}`}>
              {avgRisk}
              <span className="text-lg text-slate-400">/100</span>
            </p>
            <p className="mt-0.5 text-xs text-slate-400">{t.adminRiskSub}</p>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
          <div className="grid h-full grid-cols-3 items-center gap-4">
            {[
              { label: t.adminRiskLow, value: riskDist.low, cls: "text-green-600" },
              { label: t.adminRiskMedium, value: riskDist.medium, cls: "text-amber-600" },
              { label: t.adminRiskHigh, value: riskDist.high, cls: "text-red-600" },
            ].map((r) => (
              <div key={r.label} className="text-center">
                <p className={`text-3xl font-bold ${r.cls}`}>{r.value}</p>
                <p className="mt-1 text-sm text-slate-500">{r.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Huni */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-medium text-slate-900">{L.funnel}</h2>
        <p className="mb-5 text-xs text-slate-400">{L.funnelSub}</p>
        <div className="space-y-4">
          {funnel.map((f) => {
            const p = pct(f.value, sent);
            return (
              <div key={f.label}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="inline-flex items-center gap-2 text-slate-700">
                    <f.icon className="h-4 w-4 text-slate-400" />
                    {f.label}
                  </span>
                  <span className="font-medium text-slate-500">
                    {f.value}
                    {f.label !== L.sentL && <span className="ml-1 text-slate-400">({p}% {L.of})</span>}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${f.bar}`} style={{ width: `${f.label === L.sentL ? (sent ? 100 : 0) : p}%` }} />
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-slate-400">{L.openedNote}</p>
      </div>

      {/* Son testler */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="font-medium text-slate-900">{L.recent}</h2>
          <Link href="/admin/simulations" className="text-sm font-medium text-blue-600 hover:underline">
            {L.allTests}
          </Link>
        </div>
        {campaigns.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">{L.none}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
                  {L.cols.map((c) => (
                    <th key={c} className="px-6 py-3 font-medium">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {campaigns.slice(0, 8).map((c) => {
                  const s = c.targets.filter((x) => x.sentAt).length;
                  const o = c.targets.filter((x) => x.openedAt).length;
                  const k = c.targets.filter((x) => x.clickedAt).length;
                  const f = c.targets.filter((x) => x.submittedAt).length;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-6 py-3">
                        <Link href={`/admin/simulations/${c.id}`} className="font-medium text-slate-900 hover:text-blue-700">
                          {c.name}
                        </Link>
                      </td>
                      <td className="px-6 py-3 text-slate-600">{c.company.name}</td>
                      <td className="px-6 py-3 text-slate-600">{s}</td>
                      <td className="px-6 py-3 text-sky-600">
                        {o} <span className="text-xs text-slate-400">({pct(o, s)}%)</span>
                      </td>
                      <td className="px-6 py-3 text-amber-600">
                        {k} <span className="text-xs text-slate-400">({pct(k, s)}%)</span>
                      </td>
                      <td className="px-6 py-3 text-red-600">
                        {f} <span className="text-xs text-slate-400">({pct(f, s)}%)</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
