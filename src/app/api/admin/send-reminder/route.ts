import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isSmtpConfigured } from "@/lib/mail";
import { sendDeadlineReminderEmail } from "@/lib/emails";
import { authorizeApiAdmin } from "@/lib/auth/authorization";

export const maxDuration = 60;

export async function POST() {
  const session = await authorizeApiAdmin();
  if (session instanceof NextResponse) return session;

  if (!isSmtpConfigured()) {
    return NextResponse.json(
      { error: "SMTP ayarları eksik. .env dosyasına SMTP_HOST, SMTP_USER, SMTP_PASS ekleyin." },
      { status: 503 }
    );
  }

  // Eğitimi tamamlamamış çalışanlar (quiz'i geçmemiş)
  const incomplete = await prisma.user.findMany({
    where: {
      role: "USER",
      NOT: { phishingAttempts: { some: { passed: true } } },
    },
    select: {
      name: true,
      email: true,
      language: true,
      videoProgress: { select: { watchedPct: true } },
      company: {
        select: { id: true, name: true, logoUrl: true, primaryColor: true, emailFrom: true, deadline: true },
      },
    },
  });

  if (incomplete.length === 0) {
    return NextResponse.json({ sent: 0, message: "Tüm çalışanlar eğitimi tamamladı!" });
  }

  let sent = 0;
  const errors: string[] = [];

  async function sendOne(user: (typeof incomplete)[number]): Promise<boolean> {
    if (!user.company?.deadline) {
      console.warn(`[send-reminder] User ${user.email} has no company deadline — skipping (data integrity issue)`);
      return false;
    }
    const deadline = new Date(user.company.deadline);
    await sendDeadlineReminderEmail({
      name: user.name,
      email: user.email,
      language: user.language,
      company: user.company,
      deadline,
      videoPct: user.videoProgress?.watchedPct ?? 0,
    });
    return true;
  }

  // 20'lik gruplar halinde paralel gönder
  const BATCH_SIZE = 20;
  for (let i = 0; i < incomplete.length; i += BATCH_SIZE) {
    const batch = incomplete.slice(i, i + BATCH_SIZE);
    const results = await Promise.allSettled(batch.map(sendOne));
    results.forEach((r, idx) => {
      if (r.status === "fulfilled" && r.value) {
        sent++;
      } else if (r.status === "rejected") {
        errors.push(batch[idx].email);
        console.error(`Mail gönderilemedi: ${batch[idx].email}`, r.reason);
      }
    });
  }

  return NextResponse.json({
    sent,
    total: incomplete.length,
    errors: errors.length > 0 ? errors : undefined,
    message:
      errors.length > 0
        ? `${sent}/${incomplete.length} mail gönderildi. ${errors.length} hata.`
        : `${sent} kişiye hatırlatma maili gönderildi.`,
  });
}
