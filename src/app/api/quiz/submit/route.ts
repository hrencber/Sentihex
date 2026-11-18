import { NextRequest, NextResponse, after } from "next/server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { isPassed } from "@/lib/quiz";
import { scenarios } from "@/lib/scenarios-meta";
import { generateCertificatePdf, certificateFilename } from "@/lib/certificate";
import { isSmtpAvailable } from "@/lib/smtp";
import { renderBrandedEmail, sendMail, APP_URL, type Branding } from "@/lib/mail";

// Quiz başarıyla geçildiğinde tebrik e-postasını sertifika PDF'i ekiyle gönderir.
// Yanıttan sonra (after) çalışır; başarısız olursa kullanıcı akışını etkilemez.
async function sendCompletionEmail(
  userId: string,
  correct: number,
  total: number,
  completedAt: Date,
  certNo: string
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      language: true,
      company: { select: { id: true, name: true, logoUrl: true, primaryColor: true, emailFrom: true } },
    },
  });
  if (!user) return;
  if (!(await isSmtpAvailable(user.company?.id))) return;

  const isEN = user.language === "EN";
  const lang: "TR" | "EN" = isEN ? "EN" : "TR";
  const branding: Branding = {
    companyName: user.company?.name ?? null,
    logoUrl: user.company?.logoUrl ?? null,
    primaryColor: user.company?.primaryColor ?? null,
    emailFrom: user.company?.emailFrom ?? null,
    companyId: user.company?.id ?? null,
  };

  const pdf = generateCertificatePdf({
    name: user.name,
    correct,
    total,
    completedAt,
    lang,
    brandName: user.company?.name ?? null,
    primaryColor: user.company?.primaryColor ?? null,
    certNo,
  });

  const subject = isEN
    ? "Congratulations — Phishing Awareness Training completed"
    : "Tebrikler — Phishing Awareness Eğitimini tamamladınız";

  const heading = isEN ? `Congratulations, ${user.name}!` : `Tebrikler, ${user.name}!`;
  const bodyHtml = isEN
    ? `<p style="margin:0 0 10px">You have successfully completed the <strong>Phishing Awareness Training</strong> with a score of <strong>${correct}/${total}</strong>.</p>
       <p style="margin:0">Your certificate is attached to this email. Keep up the great security habits! 🛡️</p>`
    : `<p style="margin:0 0 10px"><strong>Phishing Awareness Eğitimi</strong>'ni <strong>${correct}/${total}</strong> puanla başarıyla tamamladınız.</p>
       <p style="margin:0">Sertifikanız bu e-postanın ekindedir. Güvenlik alışkanlıklarınızı sürdürün! 🛡️</p>`;

  const preheader = isEN
    ? `You scored ${correct}/${total}. Your certificate is attached.`
    : `${correct}/${total} puan aldınız. Sertifikanız ektedir.`;

  const { html, text } = renderBrandedEmail({
    branding,
    heading,
    bodyHtml,
    preheader,
    ctaLabel: isEN ? "Go to Platform →" : "Platforma Git →",
    ctaUrl: APP_URL,
  });

  await sendMail({
    to: user.email,
    subject,
    html,
    text,
    branding,
    replyTo: user.company?.emailFrom || undefined,
    autoSubmittedHeader: "auto-generated",
    forceSystemSmtp: true,
    attachments: [
      { filename: certificateFilename(lang), content: pdf, contentType: "application/pdf" },
    ],
  });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Güvenlik: video tamamlanmadan quiz gönderilemez
  const videoProgress = await prisma.videoProgress.findUnique({
    where: { userId: session.userId },
  });
  if (!videoProgress?.completed) {
    return NextResponse.json(
      { error: "Quiz'e girmeden önce videoyu tamamlamanız gerekiyor." },
      { status: 403 }
    );
  }

  const body = (await req.json()) as {
    answers?: Record<string, "PHISHING" | "LEGITIMATE">;
    startedAt?: string | null;
    durationSec?: number | null;
    tabSwitches?: number | null;
  };
  const answers = body.answers ?? {};
  // Raporlama metrikleri — istemciden gelir, güvenli aralıklara sıkıştırılır.
  const startedAt =
    body.startedAt && !Number.isNaN(Date.parse(body.startedAt)) ? new Date(body.startedAt) : null;
  const durationSec =
    typeof body.durationSec === "number" && body.durationSec >= 0
      ? Math.min(Math.round(body.durationSec), 24 * 60 * 60)
      : null;
  const tabSwitches =
    typeof body.tabSwitches === "number" && body.tabSwitches >= 0
      ? Math.min(Math.round(body.tabSwitches), 10000)
      : 0;

  // Doğrulama: tüm senaryolar geçerli bir cevapla yanıtlanmış olmalı
  for (const s of scenarios) {
    const a = answers[s.id];
    if (a !== "PHISHING" && a !== "LEGITIMATE") {
      return NextResponse.json(
        { error: "Tüm soruları cevaplamanız gerekiyor." },
        { status: 400 }
      );
    }
  }

  let correct = 0;
  for (const s of scenarios) {
    if (answers[s.id] === s.correctAnswer) correct++;
  }
  const total = scenarios.length;
  const passed = isPassed(correct, total);

  // attemptNo SUNUCUDA hesaplanır (istemciye güvenilmez)
  const lastAttempt = await prisma.phishingAttempt.findFirst({
    where: { userId: session.userId },
    orderBy: { attemptNo: "desc" },
    select: { attemptNo: true },
  });
  const attemptNo = (lastAttempt?.attemptNo ?? 0) + 1;

  const attempt = await prisma.phishingAttempt.create({
    data: {
      userId: session.userId,
      correct,
      total,
      passed,
      answers: JSON.stringify(answers),
      attemptNo,
      startedAt,
      durationSec,
      tabSwitches,
    },
  });

  // Başarısız olursa video ilerlemesini sıfırla — kullanıcı videoyu yeniden izlemeli
  if (!passed) {
    await prisma.videoProgress.updateMany({
      where: { userId: session.userId },
      data: { watchedPct: 0, completed: false, completedAt: null },
    });
  }

  // Geçtiyse tebrik e-postasını sertifika ekiyle yanıttan sonra gönder
  if (passed) {
    const userId = session.userId;
    const completedAt = new Date(attempt.completedAt);
    const certNo = attempt.id.slice(0, 16).toUpperCase();
    after(async () => {
      try {
        await sendCompletionEmail(userId, correct, total, completedAt, certNo);
      } catch (e) {
        console.error("Tamamlama e-postası gönderilemedi:", e);
      }
    });
  }

  // Önbelleği temizle ki /video ve /dashboard güncel (sıfırlanmış) durumu göstersin
  revalidatePath("/video");
  revalidatePath("/dashboard");
  revalidatePath("/quiz");

  return NextResponse.json({ correct, total, passed });
}
