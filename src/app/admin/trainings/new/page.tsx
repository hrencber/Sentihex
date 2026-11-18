import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireFounder } from "@/lib/auth/authorization";
import { listDepartments } from "@/lib/departments";
import { createTraining } from "@/lib/actions/trainings";
import TrainingForm from "../TrainingForm";

export default async function NewTrainingPage({
  searchParams,
}: {
  searchParams: Promise<{ dept?: string; lang?: string }>;
}) {
  const session = await requireFounder();
  const ui = session.language === "EN" ? "EN" : "TR";
  const { dept, lang } = await searchParams;
  const departments = await listDepartments();
  const preselected = departments.find((d) => d.key === dept);
  const contentLang = lang === "EN" ? "EN" : "TR";

  return (
    <div className="p-8 max-w-3xl">
      <Link
        href={preselected ? `/admin/departments/${preselected.key}?lang=${contentLang}` : "/admin/departments"}
        className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 transition-colors hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        {ui === "EN" ? "Back" : "Geri"}
      </Link>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">{ui === "EN" ? "New training" : "Yeni eğitim"}</h1>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <TrainingForm
          action={createTraining}
          ui={ui}
          mode="create"
          departments={departments}
          initial={{
            language: contentLang,
            departmentIds: preselected ? [preselected.id] : [],
            mandatory: true,
          }}
        />
      </div>
    </div>
  );
}
