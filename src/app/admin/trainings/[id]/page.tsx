import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireFounder } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import { listDepartments } from "@/lib/departments";
import { updateTraining } from "@/lib/actions/trainings";
import { signedVideoUrl } from "@/lib/blob";
import { statsForTrainings } from "@/lib/training-admin";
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
        videoIds: training.videos.map((v) => v.id),
      },
    ]),
    Promise.all(
      training.videos.map(async (v) => ({
        id: v.id,
        title: v.title,
        sizeBytes: v.sizeBytes,
        durationSec: v.durationSec,
        contentType: v.contentType,
        url: await signedVideoUrl(v.blobPathname).catch(() => null),
      }))
    ),
  ]);
  const s = stats.get(training.id);
  const firstDept = training.departments[0]?.department;
  const backHref = firstDept ? `/admin/departments/${firstDept.key}?lang=${training.language}` : "/admin/departments";

  return (
    <div className="p-8 max-w-4xl">
      <Link
        href={backHref}
        className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 transition-colors hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        {ui === "EN" ? "Back to department" : "Departmana dön"}
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{training.title}</h1>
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
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">{ui === "EN" ? "Videos" : "Videolar"}</h2>
          <VideoManager trainingId={training.id} ui={ui} videos={videos} />
        </section>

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
              title: training.title,
              description: training.description,
              language: training.language === "EN" ? "EN" : "TR",
              departmentIds: training.departments.map((d) => d.departmentId),
              mandatory: training.mandatory,
              dueDate: training.dueDate ? training.dueDate.toISOString().slice(0, 10) : null,
              published: training.published,
              videoCount: training.videos.length,
            }}
          />
        </section>
      </div>
    </div>
  );
}
