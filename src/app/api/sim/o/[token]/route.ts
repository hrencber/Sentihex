import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// 1x1 şeffaf GIF
const PIXEL = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64"
);

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  try {
    const target = await prisma.simulationTarget.findUnique({
      where: { token },
      select: { id: true, openedAt: true },
    });
    if (target && !target.openedAt) {
      await prisma.simulationTarget.update({
        where: { id: target.id },
        data: { openedAt: new Date() },
      });
    }
  } catch {
    // sessiz geç — takip pikseli hiçbir zaman hata göstermemeli
  }

  return new NextResponse(new Uint8Array(PIXEL), {
    headers: {
      "Content-Type": "image/gif",
      "Content-Length": String(PIXEL.length),
      "Cache-Control": "no-store, no-cache, must-revalidate, private",
      Pragma: "no-cache",
    },
  });
}
