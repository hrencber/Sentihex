import { prisma } from "@/lib/prisma";
import { localizeDepartment } from "@/lib/department-list";
import AddUserDialog from "./AddUserDialog";
import ExcelImportDialog from "./ExcelImportDialog";
import UsersTable from "./UsersTable";
import { getUserStatus } from "@/lib/user-status";
import { computeRiskScore } from "@/lib/risk";
import { requireAdmin } from "@/lib/auth/authorization";
import { getT } from "@/lib/i18n";

export default async function UsersPage() {
  const session = await requireAdmin();
  const t = getT(session.language);
  const lang = session.language === "EN" ? "EN" : "TR";

  const [users, companies] = await Promise.all([
    prisma.user.findMany({
      include: {
        company: { select: { name: true } },
        videoProgress: true,
        phishingAttempts: { orderBy: [{ passed: "desc" }, { completedAt: "desc" }], take: 1 },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.company.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  const rows = users.map((u) => {
    const attempt = u.phishingAttempts[0];
    const status = getUserStatus(u);
    const risk = computeRiskScore({
      status,
      correct: attempt?.correct ?? null,
      total: attempt?.total ?? null,
      attemptCount: attempt?.attemptNo ?? 0,
    });
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      department: localizeDepartment(u.department, lang),
      company: u.company?.name ?? null,
      language: u.language,
      videoCompleted: u.videoProgress?.completed ?? false,
      videoPct: Math.round(u.videoProgress?.watchedPct ?? 0),
      correct: attempt?.correct ?? null,
      total: attempt?.total ?? null,
      passed: attempt?.passed ?? null,
      status,
      riskScore: risk.score,
      riskLevel: risk.level,
      role: u.role,
      isActive: u.isActive,
      position: u.position,
      companyId: u.companyId,
    };
  });

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.adminUsersTitle}</h1>
          <p className="text-slate-500 mt-1">{t.adminUsersCount(users.length)}</p>
        </div>
        <div className="flex gap-3">
          <ExcelImportDialog lang={lang} companies={companies} />
          <AddUserDialog lang={lang} companies={companies} founder={session.role === "FOUNDER"} />
        </div>
      </div>

      {users.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white py-12 text-center text-slate-500 shadow-sm">
          {t.adminUsersEmpty}
        </div>
      ) : (
        <UsersTable rows={rows} lang={lang} companies={companies} isFounder={session.role === "FOUNDER"} />
      )}
    </div>
  );
}
