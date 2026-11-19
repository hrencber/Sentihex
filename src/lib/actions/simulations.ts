"use server";

import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { sendMail, APP_URL, type Branding } from "@/lib/mail";
import { resolveCompanySmtpConfig } from "@/lib/smtp";
import { assertAdmin } from "@/lib/auth/authorization";
import { logAuditAs } from "@/lib/audit";

type ActionResult = { error?: string; success?: boolean; sent?: number };

// FOUNDER ve ADMIN erişebilir (merkezi guard). Eski yerel kontrol yalnızca
// ADMIN'e izin verip FOUNDER'ı "Yetkisiz" ile reddediyordu.
const requireAdmin = assertAdmin;

/**
 * Yeni simülasyon kampanyası oluşturur (taslak) ve seçilen şirketin tüm
 * çalışanları için benzersiz token'lı hedef kayıtları üretir.
 */
export async function createSimCampaign(prevState: unknown, formData: FormData): Promise<ActionResult> {
  const actor = await requireAdmin();

  const name = (formData.get("name") as string)?.trim();
  const subject = (formData.get("subject") as string)?.trim();
  const bodyHtml = (formData.get("bodyHtml") as string)?.trim();
  const fromName = (formData.get("fromName") as string)?.trim() || null;
  const companyId = (formData.get("companyId") as string) || null;
  // "on" → sistem SMTP'sinden (noreply@sentihex.com), bildirim mailleri gibi
  const useSystemSmtp = formData.get("useSystemSmtp") === "on";

  if (!name || !subject || !bodyHtml) {
    return { error: "Ad, konu ve içerik zorunludur." };
  }
  if (!companyId) {
    return { error: "Lütfen bir şirket seçin." };
  }

  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) return { error: "Seçilen şirket bulunamadı." };

  const employees = await prisma.user.findMany({
    where: { role: "USER", companyId },
    select: { id: true },
  });
  if (employees.length === 0) {
    return { error: "Bu şirkette hedeflenecek çalışan yok." };
  }

  await prisma.simulationCampaign.create({
    data: {
      companyId,
      name,
      subject,
      bodyHtml,
      fromName,
      useSystemSmtp,
      status: "draft",
      createdBy: actor.email,
      targets: {
        create: employees.map((e) => ({ userId: e.id, token: randomUUID() })),
      },
    },
  });

  await logAuditAs(
    actor,
    "sim.create",
    `Simülasyon: "${name}" (${company.name}, ${employees.length} hedef)`
  );
  revalidatePath("/admin/simulations", "layout");
  return { success: true };
}

/**
 * Kampanyayı gönderir: her hedefe token'lı link + açılma pikseli enjekte edilmiş
 * (ham) phishing e-postasını yollar. İçerik bilerek markalı sarmalayıcıya
 * konmaz — gerçekçi bir phishing maili gibi görünmeli.
 */
export async function sendSimCampaign(campaignId: string): Promise<ActionResult> {
  const actor = await requireAdmin();
  if (!campaignId) return { error: "Simülasyon bulunamadı." };

  const campaign = await prisma.simulationCampaign.findUnique({
    where: { id: campaignId },
    include: {
      company: { select: { emailFrom: true } },
      targets: { include: { user: { select: { email: true } } } },
    },
  });
  if (!campaign) return { error: "Simülasyon bulunamadı." };
  if (campaign.status === "sent") return { error: "Bu simülasyon zaten gönderildi." };

  // İki gönderim modu:
  //  - useSystemSmtp=true  → sistem SMTP'sinden (noreply@sentihex.com), bildirim
  //    mailleri gibi. Şirket SMTP'si aranmaz.
  //  - useSystemSmtp=false → yalnızca şirkete özel SMTP; kurulu değilse hata ver,
  //    sessizce sisteme düşme (gerçekçilik/izolasyon korunur).
  if (!campaign.useSystemSmtp) {
    const companySmtp = await resolveCompanySmtpConfig(campaign.companyId);
    if (!companySmtp) {
      return {
        error:
          "Bu şirket için SMTP ayarlanmamış veya devre dışı. Ya Şirketler bölümünden SMTP ayarlarını yapılandırıp etkinleştirin, ya da simülasyonu 'noreply@sentihex.com üzerinden gönder' seçeneğiyle oluşturun.",
      };
    }
  }

  const camp = campaign;
  const branding: Branding = {
    // Sistem modunda companyId verilmez → sendMail doğrudan sistem SMTP'sini kullanır.
    companyId: camp.useSystemSmtp ? null : camp.companyId,
    emailFrom: camp.fromName || camp.company.emailFrom || null,
  };

  let sent = 0;
  const errors: string[] = [];

  async function sendOne(target: (typeof camp.targets)[number]) {
    const link = `${APP_URL}/sim/${target.token}`;
    // Açılma takip pikseli — display:none KULLANMA (bazı istemciler gizli görseli
    // yüklemez). 1x1, kenarlıksız, satır sonunda görünmez kalır.
    const pixel = `<img src="${APP_URL}/api/sim/o/${target.token}" width="1" height="1" alt="" style="width:1px;height:1px;border:0;opacity:0" />`;
    const html =
      (camp.bodyHtml.includes("{{link}}")
        ? camp.bodyHtml.replaceAll("{{link}}", link)
        : `${camp.bodyHtml}<p><a href="${link}">${link}</a></p>`) + pixel;

    // Sistem modunda doğrudan sistem SMTP'si (noreply@sentihex.com). Şirket
    // modunda fallbackPolicy: "fail" → şirket SMTP'si başarısız olursa sisteme
    // sessizce düşme, hatayı yükselt.
    await sendMail({
      to: target.user.email,
      subject: camp.subject,
      html,
      branding,
      forceSystemSmtp: camp.useSystemSmtp,
      fallbackPolicy: "fail",
    });
    await prisma.simulationTarget.update({
      where: { id: target.id },
      data: { sentAt: new Date() },
    });
  }

  const BATCH = 20;
  for (let i = 0; i < camp.targets.length; i += BATCH) {
    const batch = camp.targets.slice(i, i + BATCH);
    const results = await Promise.allSettled(batch.map(sendOne));
    results.forEach((r, idx) => {
      if (r.status === "fulfilled") sent++;
      else {
        errors.push(batch[idx].user.email);
        console.error(`Simülasyon maili gönderilemedi: ${batch[idx].user.email}`, r.reason);
      }
    });
  }

  // Hiç gönderilemediyse kampanyayı "sent" işaretleme — taslakta kalsın
  if (sent === 0) {
    revalidatePath("/admin/simulations", "layout");
    return {
      error: `Hiçbir mail gönderilemedi (${errors.length} hata). İlk hata kontrol edilmeli — genelde gönderen adresi SMTP kutusuna ait değildir.`,
    };
  }

  await prisma.simulationCampaign.update({
    where: { id: campaignId },
    data: { status: "sent", sentAt: new Date() },
  });

  await logAuditAs(
    actor,
    "sim.send",
    `Simülasyon gönderildi: "${campaign.name}" (${sent}/${camp.targets.length}${errors.length ? `, ${errors.length} hata` : ""})`
  );
  revalidatePath("/admin/simulations", "layout");
  return {
    success: true,
    sent,
    error: errors.length ? `${sent} gönderildi, ${errors.length} başarısız.` : undefined,
  };
}

export async function deleteSimCampaign(campaignId: string): Promise<ActionResult> {
  const actor = await requireAdmin();
  if (!campaignId) return { error: "Simülasyon bulunamadı." };

  const campaign = await prisma.simulationCampaign.findUnique({
    where: { id: campaignId },
    select: { name: true },
  });
  await prisma.simulationCampaign.delete({ where: { id: campaignId } });

  await logAuditAs(actor, "sim.delete", `Simülasyon silindi: ${campaign?.name ?? campaignId}`);
  revalidatePath("/admin/simulations", "layout");
  return { success: true };
}
