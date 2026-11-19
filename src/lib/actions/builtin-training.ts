"use server";

import { revalidatePath } from "next/cache";
import { del, head } from "@vercel/blob";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { assertFounder } from "@/lib/auth/authorization";
import { logAuditAs } from "@/lib/audit";
import { ALLOWED_VIDEO_TYPES } from "@/lib/blob";
import { BUILTIN_VIDEO_PREFIX, PHISHING_KEY } from "@/lib/builtin-training";
import { EDITABLE_FIELDS, parseQuizConfig, type EditableField } from "@/lib/phishing-quiz";
import { scenarios } from "@/lib/scenarios-meta";
import type { LocalizedText } from "@/lib/scenarios-meta";

// Yerleşik Phishing Awareness eğitiminin düzenlenmesi (yalnızca FOUNDER).

type Result = { error?: string; success?: boolean };
const msg = (lang: string, tr: string, en: string) => (lang === "EN" ? en : tr);

function revalidateAll() {
  revalidatePath("/admin/trainings", "layout");
  revalidatePath("/dashboard");
  revalidatePath("/video");
  revalidatePath("/quiz", "layout");
  revalidatePath("/admin/quiz", "layout");
}

async function ensureRow() {
  return prisma.builtinTraining.upsert({
    where: { key: PHISHING_KEY },
    create: { key: PHISHING_KEY },
    update: {},
  });
}

/** Tarayıcıdan Blob'a yüklenen videoyu TR ya da EN phishing videosu olarak ayarlar. */
export async function setPhishingVideo(input: {
  lang: "TR" | "EN";
  pathname: string;
  durationSec: number | null;
}): Promise<Result> {
  const actor = await assertFounder();
  const ui = actor.language;
  if (!input.pathname.startsWith(BUILTIN_VIDEO_PREFIX))
    return { error: msg(ui, "Geçersiz dosya yolu.", "Invalid file path.") };

  let meta;
  try {
    meta = await head(input.pathname);
  } catch {
    return { error: msg(ui, "Yüklenen dosya bulunamadı.", "Uploaded file not found.") };
  }
  if (!ALLOWED_VIDEO_TYPES.includes(meta.contentType)) {
    await del(input.pathname).catch(() => {});
    return { error: msg(ui, "Desteklenmeyen dosya türü.", "Unsupported file type.") };
  }

  const row = await ensureRow();
  const old = input.lang === "EN" ? row.videoEnPath : row.videoTrPath;
  const sec = input.durationSec && Number.isFinite(input.durationSec) ? Math.round(input.durationSec) : null;
  await prisma.builtinTraining.update({
    where: { key: PHISHING_KEY },
    data: input.lang === "EN" ? { videoEnPath: meta.pathname, videoEnSec: sec } : { videoTrPath: meta.pathname, videoTrSec: sec },
  });
  if (old && old !== meta.pathname) await del(old).catch((e) => console.error("Eski video silinemedi:", e));

  await logAuditAs(actor, "training.builtin_video", `Phishing Awareness ${input.lang} videosu değiştirildi`);
  revalidateAll();
  return { success: true };
}

/** Yüklenen videoyu kaldırıp varsayılan videoya döner. */
export async function resetPhishingVideo(lang: "TR" | "EN"): Promise<Result> {
  const actor = await assertFounder();
  const row = await ensureRow();
  const old = lang === "EN" ? row.videoEnPath : row.videoTrPath;
  await prisma.builtinTraining.update({
    where: { key: PHISHING_KEY },
    data: lang === "EN" ? { videoEnPath: null, videoEnSec: null } : { videoTrPath: null, videoTrSec: null },
  });
  if (old) await del(old).catch((e) => console.error("Video silinemedi:", e));
  await logAuditAs(actor, "training.builtin_video", `Phishing Awareness ${lang} videosu varsayılana döndü`);
  revalidateAll();
  return { success: true };
}

/** Son tarih ve geçme yüzdesi. */
export async function savePhishingSettings(prevState: unknown, formData: FormData): Promise<Result> {
  const actor = await assertFounder();
  const ui = actor.language;
  const dueRaw = String(formData.get("dueDate") ?? "").trim();
  const dueDate = dueRaw ? new Date(`${dueRaw}T23:59:59`) : null;
  if (dueDate && Number.isNaN(dueDate.getTime())) return { error: msg(ui, "Geçersiz son tarih.", "Invalid due date.") };
  const passPct = Number(formData.get("passPct"));
  if (!Number.isInteger(passPct) || passPct < 1 || passPct > 100)
    return { error: msg(ui, "Geçme yüzdesi 1-100 arasında olmalı.", "Pass percentage must be between 1 and 100.") };

  await ensureRow();
  await prisma.builtinTraining.update({ where: { key: PHISHING_KEY }, data: { dueDate, passPct } });
  await logAuditAs(actor, "training.builtin_settings", `Phishing Awareness ayarları: son tarih ${dueRaw || "yok"}, geçme %${passPct}`);
  revalidateAll();
  return { success: true };
}

/**
 * Bir quiz senaryosunu açar/kapatır ve TR/EN metinlerini kaydeder.
 * Varsayılanla aynı (ya da boş) bırakılan metinler ezilmez.
 */
export async function saveQuizScenario(input: {
  id: string;
  enabled: boolean;
  texts: Partial<Record<EditableField, LocalizedText>>;
}): Promise<Result> {
  const actor = await assertFounder();
  const ui = actor.language;
  const base = scenarios.find((s) => s.id === input.id);
  if (!base) return { error: msg(ui, "Senaryo bulunamadı.", "Scenario not found.") };

  const row = await ensureRow();
  const config = parseQuizConfig(row.quizConfig);
  const disabled = new Set(config.disabled ?? []);
  if (input.enabled) disabled.delete(input.id);
  else disabled.add(input.id);
  if (disabled.size >= scenarios.length)
    return { error: msg(ui, "En az bir senaryo açık kalmalı.", "At least one scenario must stay enabled.") };

  const override: Partial<Record<EditableField, LocalizedText>> = {};
  for (const f of EDITABLE_FIELDS) {
    const v = input.texts[f];
    if (!v) continue;
    const TR = (v.TR ?? "").trim();
    const EN = (v.EN ?? "").trim();
    const changed = (TR && TR !== base[f].TR) || (EN && EN !== base[f].EN);
    if (changed) override[f] = { TR: TR || base[f].TR, EN: EN || base[f].EN };
  }
  const overrides = { ...(config.overrides ?? {}) };
  if (Object.keys(override).length) overrides[input.id] = override;
  else delete overrides[input.id];

  await prisma.builtinTraining.update({
    where: { key: PHISHING_KEY },
    data: { quizConfig: { disabled: [...disabled], overrides } as unknown as Prisma.InputJsonValue },
  });
  await logAuditAs(actor, "training.builtin_quiz", `Phishing quiz senaryosu güncellendi: ${input.id}${input.enabled ? "" : " (kapalı)"}`);
  revalidateAll();
  return { success: true };
}

/** Senaryoyu varsayılan metinlere döndürür ve açar. */
export async function resetQuizScenario(id: string): Promise<Result> {
  const actor = await assertFounder();
  const row = await ensureRow();
  const config = parseQuizConfig(row.quizConfig);
  const overrides = { ...(config.overrides ?? {}) };
  delete overrides[id];
  const disabled = (config.disabled ?? []).filter((x) => x !== id);
  await prisma.builtinTraining.update({
    where: { key: PHISHING_KEY },
    data: { quizConfig: { disabled, overrides } as unknown as Prisma.InputJsonValue },
  });
  await logAuditAs(actor, "training.builtin_quiz", `Phishing quiz senaryosu varsayılana döndü: ${id}`);
  revalidateAll();
  return { success: true };
}
