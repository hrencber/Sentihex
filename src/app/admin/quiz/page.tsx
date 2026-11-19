import Link from "next/link";
import { ChevronRight, FileQuestion } from "lucide-react";
import { requireAdmin } from "@/lib/auth/authorization";
import { getT } from "@/lib/i18n";
import { QUIZ_AREAS } from "@/lib/quiz-areas";

// Quiz Senaryoları: her eğitimin kendi quiz alanı. Şimdilik yalnızca
// Phishing Farkındalık; yenileri lib/quiz-areas.ts'e eklenir.
export default async function AdminQuizAreasPage() {
  const session = await requireAdmin();
  const t = getT(session.language);
  const lang = session.language === "EN" ? "EN" : "TR";

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">{t.adminQuizTitle}</h1>
        <p className="mt-1 text-slate-500">
          {lang === "EN"
            ? "Select a training to view and manage its quiz scenarios."
            : "Quiz senaryolarını görmek ve yönetmek için bir eğitim seçin."}
        </p>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {QUIZ_AREAS.map((a) => (
          <Link
            key={a.slug}
            href={`/admin/quiz/${a.slug}`}
            className="group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
          >
            <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <FileQuestion className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 group-hover:text-blue-700">{a.title[lang]}</p>
              <p className="mt-0.5 text-xs text-slate-500">{a.description[lang]}</p>
              <p className="mt-1.5 text-xs font-medium text-slate-600">
                {lang === "EN" ? `${a.scenarioCount()} scenarios` : `${a.scenarioCount()} senaryo`}
              </p>
            </div>
            <ChevronRight className="h-5 w-5 flex-shrink-0 text-slate-300 transition-colors group-hover:text-blue-500" />
          </Link>
        ))}
      </div>
    </div>
  );
}
