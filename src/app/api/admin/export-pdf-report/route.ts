import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { jsPDF } from "jspdf";
import { getUserStatus } from "@/lib/user-status";
import { computeRiskScore } from "@/lib/risk";
import { formatDuration, median } from "@/lib/duration";

const txt = {
  TR: {
    title: "OmniHex — Eğitim Raporu",
    generated: "Oluşturulma",
    company: "Şirket",
    allCompanies: "Tüm Şirketler",
    total: "Toplam Çalışan",
    completed: "Tamamlayan",
    rate: "Tamamlanma Oranı",
    avgRisk: "Ort. Risk Skoru",
    avgTime: "Ort. Tamamlanma Süresi",
    statusTitle: "Durum Dağılımı",
    companyTitle: "Şirket Bazlı Özet",
    colCompany: "Şirket",
    colUsers: "Kullanıcı",
    colCompleted: "Tamamlayan",
    colRate: "Oran",
    statuses: {
      completed: "Tamamladı",
      video_done: "Video Tamamladı",
      failed: "Quiz Başarısız",
      in_progress: "Devam Eden",
      not_started: "Başlamadı",
    },
    noData: "Veri yok",
    footer: "OmniHex — Security Awareness Training",
    file: "phishing-awareness-ozet-rapor",
    locale: "tr-TR",
  },
  EN: {
    title: "OmniHex — Training Report",
    generated: "Generated",
    company: "Company",
    allCompanies: "All Companies",
    total: "Total Employees",
    completed: "Completed",
    rate: "Completion Rate",
    avgRisk: "Avg. Risk Score",
    avgTime: "Avg. Completion Time",
    statusTitle: "Status Distribution",
    companyTitle: "Per-Company Summary",
    colCompany: "Company",
    colUsers: "Users",
    colCompleted: "Completed",
    colRate: "Rate",
    statuses: {
      completed: "Completed",
      video_done: "Video Done",
      failed: "Quiz Failed",
      in_progress: "In Progress",
      not_started: "Not Started",
    },
    noData: "No data",
    footer: "OmniHex — Security Awareness Training",
    file: "phishing-awareness-summary-report",
    locale: "en-US",
  },
} as const;

type StatusKey = "completed" | "video_done" | "failed" | "in_progress" | "not_started";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const lang: "TR" | "EN" = session.language === "EN" ? "EN" : "TR";
  const tt = txt[lang];

  const companyId = req.nextUrl.searchParams.get("company") || null;

  const users = await prisma.user.findMany({
    where: { role: "EMPLOYEE", ...(companyId ? { companyId } : {}) },
    include: {
      company: { select: { name: true } },
      videoProgress: { select: { watchedPct: true, completed: true, startedAt: true } },
      phishingAttempts: {
        orderBy: { completedAt: "desc" },
        take: 1,
        select: { passed: true, correct: true, total: true, attemptNo: true, completedAt: true },
      },
    },
  });

  const selectedCompanyName = companyId
    ? (await prisma.company.findUnique({ where: { id: companyId }, select: { name: true } }))?.name ?? tt.allCompanies
    : tt.allCompanies;

  // Hesaplamalar
  const counts: Record<StatusKey, number> = {
    completed: 0,
    video_done: 0,
    failed: 0,
    in_progress: 0,
    not_started: 0,
  };
  let riskSum = 0;
  const durations: number[] = [];
  const perCompany: Record<string, { users: number; completed: number }> = {};

  for (const u of users) {
    const status = getUserStatus(u) as StatusKey;
    counts[status]++;
    const attempt = u.phishingAttempts[0];
    riskSum += computeRiskScore({
      status,
      correct: attempt?.correct ?? null,
      total: attempt?.total ?? null,
      attemptCount: attempt?.attemptNo ?? 0,
    }).score;

    if (attempt?.passed && u.videoProgress?.startedAt) {
      const ms = new Date(attempt.completedAt).getTime() - new Date(u.videoProgress.startedAt).getTime();
      if (ms > 0) durations.push(ms);
    }

    const cName = u.company?.name ?? "—";
    perCompany[cName] ??= { users: 0, completed: 0 };
    perCompany[cName].users++;
    if (status === "completed") perCompany[cName].completed++;
  }

  const total = users.length;
  const completedCount = counts.completed;
  const completionRate = total > 0 ? Math.round((completedCount / total) * 100) : 0;
  const avgRisk = total > 0 ? Math.round(riskSum / total) : 0;
  const avgTimeStr =
    durations.length > 0
      ? formatDuration(durations.reduce((a, b) => a + b, 0) / durations.length, lang)
      : tt.noData;
  void median; // medyan ileride kullanılmak üzere import edildi

  // ── PDF ──────────────────────────────────────────────────────────
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W = 210;
  let y = 0;

  // Üst bant
  doc.setFillColor(12, 31, 63); // navy
  doc.rect(0, 0, W, 30, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(tt.title, 14, 14);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const now = new Date().toLocaleString(tt.locale);
  doc.text(`${tt.generated}: ${now}   •   ${tt.company}: ${selectedCompanyName}`, 14, 22);

  y = 42;

  // Metrik kutuları (2 satır x 2-3)
  const metrics = [
    { label: tt.total, value: String(total) },
    { label: tt.completed, value: String(completedCount) },
    { label: tt.rate, value: `%${completionRate}` },
    { label: tt.avgRisk, value: `${avgRisk}/100` },
    { label: tt.avgTime, value: avgTimeStr },
  ];
  const boxW = 58;
  const boxH = 22;
  const gap = 6;
  let mx = 14;
  let my = y;
  metrics.forEach((m, i) => {
    if (i === 3) {
      mx = 14;
      my += boxH + gap;
    }
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(mx, my, boxW, boxH, 2, 2, "FD");
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(8);
    doc.text(m.label, mx + 4, my + 7);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text(m.value, mx + 4, my + 17);
    doc.setFont("helvetica", "normal");
    mx += boxW + gap;
  });

  y = my + boxH + 14;

  // Durum dağılımı (yatay barlar)
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(tt.statusTitle, 14, y);
  y += 8;

  const statusColors: Record<StatusKey, [number, number, number]> = {
    completed: [34, 197, 94],
    video_done: [59, 130, 246],
    failed: [239, 68, 68],
    in_progress: [245, 158, 11],
    not_started: [148, 163, 184],
  };
  const statusOrder: StatusKey[] = ["completed", "video_done", "failed", "in_progress", "not_started"];
  const barMaxW = 120;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  for (const key of statusOrder) {
    const c = counts[key];
    const pct = total > 0 ? c / total : 0;
    doc.setTextColor(71, 85, 105);
    doc.text(tt.statuses[key], 14, y + 3.5);
    // bar arka plan
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(60, y, barMaxW, 5, 1, 1, "F");
    // bar dolu
    if (pct > 0) {
      doc.setFillColor(...statusColors[key]);
      doc.roundedRect(60, y, Math.max(2, barMaxW * pct), 5, 1, 1, "F");
    }
    doc.setTextColor(15, 23, 42);
    doc.text(`${c}`, 60 + barMaxW + 4, y + 4);
    y += 9;
  }

  y += 8;

  // Şirket bazlı özet tablo
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(tt.companyTitle, 14, y);
  y += 8;

  // tablo başlığı
  doc.setFillColor(241, 245, 249);
  doc.rect(14, y - 5, W - 28, 8, "F");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(tt.colCompany, 16, y);
  doc.text(tt.colUsers, 120, y);
  doc.text(tt.colCompleted, 145, y);
  doc.text(tt.colRate, 178, y);
  y += 7;

  doc.setFont("helvetica", "normal");
  doc.setTextColor(30, 41, 59);
  const companyEntries = Object.entries(perCompany).sort((a, b) => b[1].users - a[1].users);
  for (const [name, data] of companyEntries) {
    if (y > 280) {
      doc.addPage();
      y = 20;
    }
    const rate = data.users > 0 ? Math.round((data.completed / data.users) * 100) : 0;
    doc.text(name.length > 45 ? name.slice(0, 44) + "…" : name, 16, y);
    doc.text(String(data.users), 122, y);
    doc.text(String(data.completed), 150, y);
    doc.text(`%${rate}`, 178, y);
    doc.setDrawColor(241, 245, 249);
    doc.line(14, y + 2, W - 14, y + 2);
    y += 8;
  }

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(tt.footer, W / 2, 290, { align: "center" });

  const pdf = Buffer.from(doc.output("arraybuffer"));
  const fname = `${tt.file}-${new Date().toISOString().split("T")[0]}.pdf`;

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fname}"`,
    },
  });
}
