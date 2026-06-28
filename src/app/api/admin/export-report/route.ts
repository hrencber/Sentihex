import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const users = await prisma.user.findMany({
    where: { role: "EMPLOYEE" },
    include: {
      company: { select: { name: true } },
      videoProgress: true,
      phishingAttempts: { orderBy: { completedAt: "desc" }, take: 1 },
    },
    orderBy: { name: "asc" },
  });

  const data = users.map((u) => {
    const attempt = u.phishingAttempts[0];
    const status = !u.videoProgress?.watchedPct
      ? "Başlamadı"
      : !u.videoProgress?.completed
      ? "Video İzleniyor"
      : !attempt
      ? "Video Tamamladı"
      : attempt.passed
      ? "Tamamladı"
      : "Quiz Başarısız";

    return {
      "Ad Soyad": u.name,
      "E-posta": u.email,
      "Şirket": u.company?.name ?? "",
      "Departman": u.department ?? "",
      "Dil": u.language === "EN" ? "İngilizce" : "Türkçe",
      "Video %": Math.round(u.videoProgress?.watchedPct ?? 0),
      "Doğru Cevap": attempt ? `${attempt.correct}/${attempt.total}` : "",
      "Deneme Sayısı": attempt?.attemptNo ?? "",
      "Durum": status,
      "Son Quiz Tarihi": attempt?.completedAt
        ? new Date(attempt.completedAt).toLocaleDateString("tr-TR")
        : "",
    };
  });

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Rapor");

  const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": "attachment; filename=rapor.xlsx",
    },
  });
}
