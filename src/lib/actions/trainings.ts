"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { del, head } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import { assertFounder } from "@/lib/auth/authorization";
import { logAuditAs } from "@/lib/audit";
import { ALLOWED_VIDEO_TYPES, TRAINING_VIDEO_PREFIX } from "@/lib/blob";

// Eğitim yönetimi (yalnızca FOUNDER — quiz/simülasyon yönetimiyle aynı yetki).

type Result = { error?: string; success?: boolean };

function msg(lang: string, tr: string, en: string) {
  return lang === "EN" ? en : tr;
}

function revalidateTrainingPaths(trainingId?: string) {
  revalidatePath("/admin/trainings", "layout");
  if (trainingId) revalidatePath(`/admin/trainings/${trainingId}`);
  revalidatePath("/trainings", "layout");
}

function parseTrainingForm(formData: FormData) {
  // Diller: TR, EN ya da ikisi (BOTH). Her seçili dilin kendi başlığı/açıklaması vardır.
  const langs = formData.getAll("languages").map(String);
  const hasTr = langs.includes("TR");
  const hasEn = langs.includes("EN");
  const language = hasTr && hasEn ? "BOTH" : hasEn ? "EN" : "TR";
  const titleTr = hasTr || !hasEn ? String(formData.get("titleTr") ?? "").trim() : "";
  const titleEn = hasEn ? String(formData.get("titleEn") ?? "").trim() : "";
  const descriptionTr = hasTr ? String(formData.get("descriptionTr") ?? "").trim() || null : null;
  const descriptionEn = hasEn ? String(formData.get("descriptionEn") ?? "").trim() || null : null;
  const missingTitle = (language !== "EN" && !titleTr) || (language !== "TR" && !titleEn);
  // `title` Türkçe başlıktır; yalnızca İngilizce eğitimde İngilizce başlığın kopyası
  const title = titleTr || titleEn;
  const description = language === "EN" ? descriptionEn : descriptionTr;
  const mandatory = formData.get("mandatory") === "on" || formData.get("mandatory") === "true";
  const published = formData.get("published") === "on" || formData.get("published") === "true";
  const dueRaw = String(formData.get("dueDate") ?? "").trim();
  const dueDate = dueRaw ? new Date(`${dueRaw}T23:59:59`) : null;
  const departmentIds = formData.getAll("departmentIds").map(String).filter(Boolean);
  return {
    title,
    description,
    titleEn: titleEn || null,
    descriptionEn,
    language,
    missingTitle,
    mandatory,
    published,
    dueDate,
    departmentIds,
  };
}

/** Eğitimin sunulduğu her dilde en az bir video var mı? (yayınlama koşulu) */
async function missingVideoLanguages(trainingId: string, language: string): Promise<string[]> {
  const counts = await prisma.trainingVideo.groupBy({
    by: ["language"],
    where: { trainingId },
    _count: { _all: true },
  });
  const need = language === "BOTH" ? ["TR", "EN"] : [language];
  return need.filter((l) => !counts.some((c) => c.language === l && c._count._all > 0));
}

export async function createTraining(prevState: unknown, formData: FormData): Promise<Result> {
  const actor = await assertFounder();
  const lang = actor.language;
  const f = parseTrainingForm(formData);

  if (f.missingTitle)
    return { error: msg(lang, "Seçilen her dil için başlık zorunludur.", "A title is required for every selected language.") };
  if (f.departmentIds.length === 0)
    return { error: msg(lang, "En az bir departman seçin.", "Select at least one department.") };
  if (f.dueDate && Number.isNaN(f.dueDate.getTime()))
    return { error: msg(lang, "Geçersiz son tarih.", "Invalid due date.") };

  const created = await prisma.training.create({
    data: {
      title: f.title,
      description: f.description,
      titleEn: f.titleEn,
      descriptionEn: f.descriptionEn,
      language: f.language,
      mandatory: f.mandatory,
      // Videosu olmayan eğitim yayınlanamaz — ilk oluşturma her zaman taslak
      published: false,
      dueDate: f.dueDate,
      createdBy: actor.email,
      departments: { create: f.departmentIds.map((departmentId) => ({ departmentId })) },
    },
    select: { id: true },
  });

  await logAuditAs(actor, "training.create", `Eğitim oluşturuldu: ${f.title} (${f.language})`);
  revalidateTrainingPaths(created.id);
  redirect(`/admin/trainings/${created.id}`);
}

export async function updateTraining(trainingId: string, prevState: unknown, formData: FormData): Promise<Result> {
  const actor = await assertFounder();
  const lang = actor.language;
  const f = parseTrainingForm(formData);

  if (f.missingTitle)
    return { error: msg(lang, "Seçilen her dil için başlık zorunludur.", "A title is required for every selected language.") };
  if (f.departmentIds.length === 0)
    return { error: msg(lang, "En az bir departman seçin.", "Select at least one department.") };

  const existing = await prisma.training.findUnique({ where: { id: trainingId }, select: { id: true } });
  if (!existing) return { error: msg(lang, "Eğitim bulunamadı.", "Training not found.") };
  if (f.published) {
    const missing = await missingVideoLanguages(trainingId, f.language);
    if (missing.length)
      return {
        error: msg(
          lang,
          `Yayınlamak için şu dillerde en az bir video ekleyin: ${missing.join(", ")}`,
          `Add at least one video in: ${missing.join(", ")} before publishing.`
        ),
      };
  }

  await prisma.$transaction([
    prisma.trainingDepartment.deleteMany({ where: { trainingId } }),
    prisma.training.update({
      where: { id: trainingId },
      data: {
        title: f.title,
        description: f.description,
        titleEn: f.titleEn,
        descriptionEn: f.descriptionEn,
        language: f.language,
        mandatory: f.mandatory,
        published: f.published,
        dueDate: f.dueDate,
        departments: { create: f.departmentIds.map((departmentId) => ({ departmentId })) },
      },
    }),
  ]);

  await logAuditAs(actor, "training.update", `Eğitim güncellendi: ${f.title}`);
  revalidateTrainingPaths(trainingId);
  return { success: true };
}

export async function deleteTraining(trainingId: string): Promise<Result> {
  const actor = await assertFounder();
  const training = await prisma.training.findUnique({
    where: { id: trainingId },
    include: { videos: { select: { blobPathname: true } } },
  });
  if (!training) return { error: msg(actor.language, "Eğitim bulunamadı.", "Training not found.") };

  await prisma.training.delete({ where: { id: trainingId } });
  // Blob dosyalarını da sil (best-effort)
  const paths = training.videos.map((v) => v.blobPathname);
  if (paths.length) await del(paths).catch((e) => console.error("Blob silinemedi:", e));

  await logAuditAs(actor, "training.delete", `Eğitim silindi: ${training.title}`);
  revalidateTrainingPaths();
  return { success: true };
}

/**
 * Tarayıcıdan Blob'a yüklenen videoyu eğitime ekler. Dosyanın gerçekten yüklendiği,
 * doğru klasörde olduğu ve türünün video olduğu Blob API'den doğrulanır.
 */
export async function addTrainingVideo(input: {
  trainingId: string;
  pathname: string;
  title: string;
  durationSec: number | null;
  /** Videonun dili (eğitimin sunduğu dillerden biri) */
  language: "TR" | "EN";
}): Promise<Result> {
  const actor = await assertFounder();
  const lang = actor.language;
  const videoLang = input.language === "EN" ? "EN" : "TR";

  const training = await prisma.training.findUnique({
    where: { id: input.trainingId },
    select: { id: true, title: true, language: true },
  });
  if (!training) return { error: msg(lang, "Eğitim bulunamadı.", "Training not found.") };
  if (training.language !== "BOTH" && training.language !== videoLang)
    return { error: msg(lang, "Eğitim bu dilde sunulmuyor.", "The training is not offered in this language.") };
  const sameLangCount = await prisma.trainingVideo.count({ where: { trainingId: training.id, language: videoLang } });
  if (!input.pathname.startsWith(`${TRAINING_VIDEO_PREFIX}${training.id}/`))
    return { error: msg(lang, "Geçersiz dosya yolu.", "Invalid file path.") };

  let meta;
  try {
    meta = await head(input.pathname);
  } catch {
    return { error: msg(lang, "Yüklenen dosya bulunamadı.", "Uploaded file not found.") };
  }
  if (!ALLOWED_VIDEO_TYPES.includes(meta.contentType)) {
    await del(input.pathname).catch(() => {});
    return { error: msg(lang, "Desteklenmeyen dosya türü.", "Unsupported file type.") };
  }

  const title = input.title.trim() || `Video ${sameLangCount + 1}`;
  await prisma.trainingVideo.create({
    data: {
      trainingId: training.id,
      title,
      blobPathname: meta.pathname,
      contentType: meta.contentType,
      sizeBytes: Math.min(meta.size, 2147483647),
      durationSec: input.durationSec && Number.isFinite(input.durationSec) ? Math.round(input.durationSec) : null,
      language: videoLang,
      sortOrder: sameLangCount, // sıra her dil içinde ayrı
    },
  });

  await logAuditAs(actor, "training.video_add", `Video eklendi (${videoLang}): ${title} → ${training.title}`);
  revalidateTrainingPaths(training.id);
  return { success: true };
}

export async function renameTrainingVideo(videoId: string, title: string): Promise<Result> {
  const actor = await assertFounder();
  const clean = title.trim();
  if (!clean) return { error: msg(actor.language, "Başlık boş olamaz.", "Title cannot be empty.") };
  const v = await prisma.trainingVideo.update({ where: { id: videoId }, data: { title: clean } });
  revalidateTrainingPaths(v.trainingId);
  return { success: true };
}

export async function deleteTrainingVideo(videoId: string): Promise<Result> {
  const actor = await assertFounder();
  const video = await prisma.trainingVideo.findUnique({
    where: { id: videoId },
    include: { training: { select: { id: true, title: true, published: true, language: true } } },
  });
  if (!video) return { error: msg(actor.language, "Video bulunamadı.", "Video not found.") };

  await prisma.$transaction(async (tx) => {
    await tx.trainingVideo.delete({ where: { id: videoId } });
    // Sıra numaralarını (aynı dil içinde) sıkıştır
    const rest = await tx.trainingVideo.findMany({
      where: { trainingId: video.trainingId, language: video.language },
      orderBy: { sortOrder: "asc" },
      select: { id: true },
    });
    for (const [i, r] of rest.entries()) {
      await tx.trainingVideo.update({ where: { id: r.id }, data: { sortOrder: i } });
    }
  });
  await del(video.blobPathname).catch((e) => console.error("Blob silinemedi:", e));
  // Sunulan bir dilin son videosu silindiyse eğitimi taslağa çek (o dilde boş eğitim yayında kalmasın)
  if (video.training.published && (await missingVideoLanguages(video.trainingId, video.training.language)).length) {
    await prisma.training.update({ where: { id: video.trainingId }, data: { published: false } });
  }

  await logAuditAs(actor, "training.video_delete", `Video silindi: ${video.title} → ${video.training.title}`);
  revalidateTrainingPaths(video.trainingId);
  return { success: true };
}

export async function moveTrainingVideo(videoId: string, direction: "up" | "down"): Promise<Result> {
  await assertFounder();
  const video = await prisma.trainingVideo.findUnique({ where: { id: videoId } });
  if (!video) return { error: "Video bulunamadı." };

  const siblings = await prisma.trainingVideo.findMany({
    where: { trainingId: video.trainingId, language: video.language },
    orderBy: { sortOrder: "asc" },
    select: { id: true },
  });
  const idx = siblings.findIndex((s) => s.id === videoId);
  const swapWith = direction === "up" ? idx - 1 : idx + 1;
  if (swapWith < 0 || swapWith >= siblings.length) return { success: true };

  const order = siblings.map((s) => s.id);
  [order[idx], order[swapWith]] = [order[swapWith], order[idx]];
  await prisma.$transaction(
    order.map((id, i) => prisma.trainingVideo.update({ where: { id }, data: { sortOrder: i } }))
  );
  revalidateTrainingPaths(video.trainingId);
  return { success: true };
}
