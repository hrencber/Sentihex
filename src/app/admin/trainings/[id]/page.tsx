import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireFounder } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import { listDepartments } from "@/lib/departments";
import { updateTraining } from "@/lib/actions/trainings";
import { signedVideoUrl } from "@/lib/blob";
import { statsForTrainings } from "@/lib/training-admin";
import { trainingLanguages, trainingText } from "@/lib/trainings";
import TrainingForm from "../TrainingForm";
import VideoManager from "./VideoManager";
import DeleteTrainingButton from "./DeleteTrainingButton";

export default async function EditTrainingPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireFounder();
  const ui = session.language === "EN" ? "EN" : "TR";
  const { id } = await params;

  const training = await prisma.training.findUnique({
    where: { id },
    include: {
      departments: { include: { department: true } },
      videos: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!training) notFound();

  const [departments, stats, videos] = await Promise.all([
    listDepartments(),
    statsForTrainings([
      {
        id: training.id,
        language: training.language,
        departmentIds: training.departments.map((d) => d.departmentId),
        includesGeneral: training.departments.some((d) => d.department.isGeneral),
        videos: training.videos.map((v) => ({ id: v.id, language: v.language })),
      },
    ]),
    Promise.all(
      training.videos.map(async (v) => ({
        id: v.id,
        language: v.language,
        title: v.title,
        sizeBytes: v.sizeBytes,
        durationSec: v.durationSec,
        contentType: v.contentType,
        url: await signedVideoUrl(v.blobPathname).catch(() => null),
      }))
    ),
  ]);
  const s = stats.get(training.id);
  const backHref = "/admin/trainings";
  const langs = trainingLanguages(training.language);
  const canPublish = langs.every((l) => videos.some((v) => v.language === l));
  const LANG_NAME = {
    TR: ui === "EN" ? "Turkish videos" : "Türkçe videolar",
    EN: ui === "EN" ? "English videos" : "İngilizce videolar",
  } as const;
  // Eğitimden çıkarılmış bir dilde kalan videolar (gizli; silinebilir)
  const orphanLangs = (["TR", "EN"] as const).filter((l) => !langs.includes(l) && videos.some((v) => v.language === l));

  return (
    <div className="p-8 max-w-4xl">
      <Link
        href={backHref}
        className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 transition-colors hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        {ui === "EN" ? "Trainings" : "Eğitimler"}
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{trainingText(training, ui).title}</h1>
          <p className="mt-1 text-xs font-medium text-slate-500">{langs.join(" · ")}</p>
          {s && training.published && (
            <p className="mt-1 text-sm text-slate-500">
              {ui === "EN"
                ? `${s.completed} of ${s.assigned} employees completed · ${s.inProgress} in progress`
                : `${s.assigned} çalışandan ${s.completed} tamamladı · ${s.inProgress} devam ediyor`}
            </p>
          )}
        </div>
        <DeleteTrainingButton trainingId={training.id} ui={ui} redirectTo={backHref} />
      </div>

      <div className="grid gap-6">
        {/* Her dil için ayrı video listesi (Phishing Awareness'taki TR / EN videolar gibi) */}
        <div className={`grid gap-6 ${langs.length === 2 ? "xl:grid-cols-2" : ""}`}>
          {[...langs, ...orphanLangs].map((l) => (
            <section key={l} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-1 text-sm font-semibold text-slate-900">{LANG_NAME[l]}</h2>
              {orphanLangs.includes(l as "TR" | "EN") ? (
                <p className="mb-4 text-xs text-amber-700">
                  {ui === "EN"
                    ? "This language is no longer offered; these videos are hidden from employees."
                    : "Bu dil artık sunulmuyor; bu videolar çalışanlara gösterilmez."}
                </p>
              ) : (
                <p className="mb-4 text-xs text-slate-500">
                  {ui === "EN"
                    ? `Shown to employees of ${l} companies.`
                    : `Dili ${l} olan şirketlerin çalışanlarına gösterilir.`}
                </p>
              )}
              <VideoManager
                trainingId={training.id}
                ui={ui}
                language={l}
                videos={videos.filter((v) => v.language === l)}
              />
            </section>
          ))}
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            {ui === "EN" ? "Training details" : "Eğitim bilgileri"}
          </h2>
          <TrainingForm
            key={training.updatedAt.toISOString()}
            action={updateTraining.bind(null, training.id)}
            ui={ui}
            mode="edit"
            departments={departments}
            initial={{
              title: training.language === "EN" ? "" : training.title,
              description: training.language === "EN" ? null : training.description,
              titleEn: training.titleEn,
              descriptionEn: training.descriptionEn,
              languages: langs,
              departmentIds: training.departments.map((d) => d.departmentId),
              mandatory: training.mandatory,
              dueDate: training.dueDate ? training.dueDate.toISOString().slice(0, 10) : null,
              published: training.published,
              canPublish,
            }}
          />
        </section>
      </div>
    </div>
  );
}
