import Link from "next/link";
import { FolderOpen, Users, PlayCircle, Globe2 } from "lucide-react";
import { requireFounder } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import { departmentName, listDepartments } from "@/lib/departments";

export default async function DepartmentsPage() {
  const session = await requireFounder();
  const lang = session.language === "EN" ? "EN" : "TR";
  const L =
    lang === "EN"
      ? {
          title: "Departments",
          sub: "Each department is a training module. Employees see their own department's trainings plus General, in their company's language.",
          employees: "employees",
          trainings: "trainings",
          generalNote: "Visible to all employees",
        }
      : {
          title: "Departmanlar",
          sub: "Her departman bir eğitim modülüdür. Çalışanlar kendi departmanının ve Genel'in eğitimlerini, şirketlerinin dilinde görür.",
          employees: "çalışan",
          trainings: "eğitim",
          generalNote: "Tüm çalışanlara görünür",
        };

  const [departments, userCounts, trainingLinks] = await Promise.all([
    listDepartments(),
    prisma.user.groupBy({ by: ["departmentId"], where: { role: "USER" }, _count: { _all: true } }),
    prisma.trainingDepartment.findMany({ select: { departmentId: true, training: { select: { language: true } } } }),
  ]);
  const totalUsers = userCounts.reduce((a, r) => a + r._count._all, 0);

  return (
    <div className="p-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">{L.title}</h1>
        <p className="mt-1 max-w-3xl text-slate-500">{L.sub}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {departments.map((d) => {
          const users = d.isGeneral
            ? totalUsers
            : userCounts.find((u) => u.departmentId === d.id)?._count._all ?? 0;
          const links = trainingLinks.filter((t) => t.departmentId === d.id);
          const tr = links.filter((l) => l.training.language === "TR").length;
          const en = links.filter((l) => l.training.language === "EN").length;
          return (
            <Link
              key={d.id}
              href={`/admin/departments/${d.key}`}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${
                    d.isGeneral ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {d.isGeneral ? <Globe2 className="h-5 w-5" /> : <FolderOpen className="h-5 w-5" />}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 group-hover:text-blue-700">{departmentName(d, lang)}</p>
                  <p className="text-xs text-slate-400">
                    {lang === "EN" ? d.nameTr : d.nameEn}
                    {d.isGeneral && ` · ${L.generalNote}`}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-slate-400" />
                  {users} {L.employees}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <PlayCircle className="h-4 w-4 text-slate-400" />
                  {tr + en} {L.trainings}
                  <span className="text-xs text-slate-400">
                    (TR {tr} · EN {en})
                  </span>
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
