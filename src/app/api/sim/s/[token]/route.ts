import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Sahte formun gönderildiği uç. GÜVENLİK: girilen değerler (şifre vb.) OKUNMAZ ve
// KAYDEDİLMEZ — yalnızca "form gönderildi" olayı işaretlenir, sonra farkındalık
// sayfasına yönlendirilir.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  try {
    const target = await prisma.simulationTarget.findUnique({
      where: { token },
      select: { id: true, submittedAt: true, clickedAt: true, openedAt: true },
    });
    if (target) {
      const now = new Date();
      // Form gönderimi; açma ve tıklamayı da kanıtlar — hepsini geri-doldur
      await prisma.simulationTarget.update({
        where: { id: target.id },
        data: {
          submittedAt: target.submittedAt ?? now,
          clickedAt: target.clickedAt ?? now,
          openedAt: target.openedAt ?? now,
        },
      });
    }
  } catch {
    // sessiz geç
  }

  return NextResponse.redirect(new URL(`/sim/${token}?done=1`, req.url), 303);
}
