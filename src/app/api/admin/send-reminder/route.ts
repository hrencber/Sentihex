import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { getDeadline } from "@/lib/config";
import { isSmtpConfigured } from "@/lib/mail";
import { sendDeadlineReminderEmail } from "@/lib/emails";

export const maxDuration = 60;

export async function POST() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  if (!isSmtpConfigured()) {
    return NextResponse.json(
      { error: "SMTP ayarları eksik. .env dosyasına SMTP_HOST, SMTP_USER, SMTP_PASS ekleyin." },
      { status: 503 }
    );
  }

  // Eğitimi tamamlamamış çalışanlar (quiz'i geçmemiş)
  const incomplete = await prisma.user.findMany({
    where: {
      role: "EMPLOYEE",
      NOT: { phishingAttempts: { some: { passed: true } } },
    },
    select: {
      name: true,
      email: true,
      language: true,
      videoProgress: { select: { watchedPct: true } },
      company: {
        select: { name: true, logoUrl: true, primaryColor: true, emailFrom: true, deadline: true },
      },
    },
  });

  if (incomplete.length === 0) {
    return NextResponse.json({ sent: 0, message: "Tüm çalışanlar eğitimi tamamladı!" });
  }

  // Şirketi olmayan (veya son tarihi olmayan) kullanıcılar için global varsayılan
  const globalDeadline = await getDeadline();

  let sent = 0;
  const errors: string[] = [];

  async function sendOne(user: (typeof incomplete)[number]) {
    const deadline = user.company?.deadline ? new Date(user.company.deadline) : globalDeadline;
    await sendDeadlineReminderEmail({
      name: user.name,
      email: user.email,
      language: user.language,
      company: user.company,
      deadline,
      videoPct: user.videoProgress?.watchedPct ?? 0,
    });
  }

  // 20'lik gruplar halinde paralel gönder
  const BATCH_SIZE = 20;
  for (let i = 0; i < incomplete.length; i += BATCH_SIZE) {
    const batch = incomplete.slice(i, i + BATCH_SIZE);
    const results = await Promise.allSettled(batch.map(sendOne));
    results.forEach((r, idx) => {
      if (r.status === "fulfilled") {
        sent++;
      } else {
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
