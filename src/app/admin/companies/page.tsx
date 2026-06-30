import { prisma } from "@/lib/prisma";
import { getFreshSession } from "@/lib/current-user";
import { getT } from "@/lib/i18n";
import { deadlineFormatted, deadlineToInputValue } from "@/lib/config";
import CompaniesManager from "./CompaniesManager";

export default async function AdminCompaniesPage() {
  const session = await getFreshSession();
  const lang = session?.language === "EN" ? "EN" : "TR";
  const t = getT(lang);
  const locale = lang === "EN" ? "en" : "tr";

  const companies = await prisma.company.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { users: true } } },
  });

  const rows = companies.map((c) => ({
    id: c.id,
    name: c.name,
    logoUrl: c.logoUrl,
    primaryColor: c.primaryColor,
    emailFrom: c.emailFrom,
    userCount: c._count.users,
    deadlineInput: deadlineToInputValue(new Date(c.deadline)),
    deadlineFormatted: deadlineFormatted(new Date(c.deadline), locale),
  }));

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.adminCompaniesTitle}</h1>
          <p className="text-slate-500 mt-1">{t.adminCompaniesSub}</p>
        </div>
      </div>

      <CompaniesManager companies={rows} lang={lang} sessionRole={session?.role} />
    </div>
  );
}
