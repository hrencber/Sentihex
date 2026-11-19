import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { ALLOWED_VIDEO_TYPES, MAX_VIDEO_BYTES, TRAINING_VIDEO_PREFIX } from "@/lib/blob";
import { BUILTIN_VIDEO_PREFIX, PHISHING_KEY } from "@/lib/builtin-training";

// Tarayıcıdan doğrudan Vercel Blob'a (private) video yükleme için kısa ömürlü
// yükleme jetonu üretir. Dosya bu sunucudan geçmez (Vercel'in 4.5 MB gövde sınırı yok).
// Kayıt, yükleme bitince addTrainingVideo() server action'ı ile yapılır.
export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody;

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const session = await getSession();
        if (!session || session.role !== "FOUNDER") throw new Error("Unauthorized");

        const payload = clientPayload ?? "";
        if (payload === `builtin:${PHISHING_KEY}`) {
          // Yerleşik Phishing Awareness videosu (TR/EN)
          if (!pathname.startsWith(BUILTIN_VIDEO_PREFIX)) throw new Error("Invalid pathname");
        } else {
          const trainingId = payload;
          const exists = await prisma.training.findUnique({ where: { id: trainingId }, select: { id: true } });
          if (!exists) throw new Error("Training not found");
          if (!pathname.startsWith(`${TRAINING_VIDEO_PREFIX}${trainingId}/`)) throw new Error("Invalid pathname");
        }

        return {
          allowedContentTypes: ALLOWED_VIDEO_TYPES,
          maximumSizeInBytes: MAX_VIDEO_BYTES,
          addRandomSuffix: true,
          validUntil: Date.now() + 2 * 60 * 60 * 1000, // büyük dosyalar için 2 saat
        };
      },
    });
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
