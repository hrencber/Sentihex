import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPhishingSettings } from "@/lib/builtin-training";
import { getSession } from "@/lib/session";
import { daysLeftFrom } from "@/lib/config";
import { sendDeadlineReminderEmail } from "@/lib/emails";

export const maxDuration = 60;

// Hatırlatma gönderilecek gün sayıları (son tarihe kalan)
const REMINDER_DAYS = new Set([7, 3, 1]);

/**
 * Zamanlanmış son tarih hatırlatması.
 * Günde bir kez çağrılması beklenir (cron). Son tarihine 7, 3 veya 1 gün kalan
 * ve eğitimi tamamlamamış kullanıcılara şirket markalı hatırlatma gönderir.
 *
 * Yetki: CRON_SECRET tanımlıysa `Authorization: Bearer <secret>` veya `?secret=`
 * eşleşmesi gerekir. Tanımlı değilse yalnızca ADMIN oturumu tetikleyebilir.
 */
async function authorize(req: NextRequest): Promise<boolean> {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const header = req.headers.get("authorization");
    const fromHeader = header === `Bearer ${secret}`;
    const fromQuery = req.nextUrl.searchParams.get("secret") === secret;
    if (fromHeader || fromQuery) return true;
  }
  const session = await getSession();
  return !!session && (session.role === "FOUNDER" || session.role === "ADMIN");
}

async function run() {
  // Son tarih eğitim bazlı: Phishing Awareness'ın son tarihi (Admin > Eğitimler).
  // Son tarih yoksa hatırlatma gönderilmez.
  const phishing = await getPhishingSettings();
  if (!phishing?.dueDate) {
    return NextResponse.json({ sent: 0, message: "Phishing Awareness için son tarih tanımlı değil — hatırlatma yok." });
  }
  const deadline = phishing.dueDate;
  const daysLeft = daysLeftFrom(deadline);
  if (!REMINDER_DAYS.has(daysLeft)) {
    return NextResponse.json({ sent: 0, message: `Bugün hatırlatma günü değil (${daysLeft} gün kaldı).` });
  }

  const incomplete = await prisma.user.findMany({
    where: {
      role: "USER",
      isActive: true,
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

  let sent = 0;
  const errors: string[] = [];
  const byDay: Record<number, number> = { 7: 0, 3: 0, 1: 0 };

  for (const user of incomplete) {
    try {
      await sendDeadlineReminderEmail({
        name: user.name,
        email: user.email,
        language: user.language,
        company: user.company,
        deadline,
        daysLeft,
        videoPct: user.videoProgress?.watchedPct ?? 0,
      });
      sent++;
      byDay[daysLeft]++;
    } catch (e) {
      errors.push(user.email);
      console.error(`Hatırlatma gönderilemedi (${user.email}):`, e);
    }
  }

  return NextResponse.json({
    sent,
    byDay,
    errors: errors.length > 0 ? errors : undefined,
    message: `${sent} hatırlatma gönderildi (7 gün: ${byDay[7]}, 3 gün: ${byDay[3]}, 1 gün: ${byDay[1]}).`,
  });
}

export async function GET(req: NextRequest) {
  if (!(await authorize(req))) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }
  return run();
}

export async function POST(req: NextRequest) {
  if (!(await authorize(req))) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }
  return run();
}
