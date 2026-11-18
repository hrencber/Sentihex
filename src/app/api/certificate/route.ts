import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { generateCertificatePdf, certificateFilename } from "@/lib/certificate";
import { getPhishingCertificate, getTrainingCertificate } from "@/lib/certificate-data";

// GET /api/certificate              → Phishing farkındalık sertifikası
// GET /api/certificate?training=ID  → ilgili video eğitiminin sertifikası
// Sertifika dili/markası şirkete göre belirlenir (Waternet → TR, Purunity → EN).
export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const trainingId = new URL(request.url).searchParams.get("training");
  const data = trainingId
    ? await getTrainingCertificate(session.userId, trainingId)
    : await getPhishingCertificate(session.userId);

  if (!data) return NextResponse.json({ error: "Eğitim tamamlanmamış" }, { status: 403 });

  const pdf = generateCertificatePdf(data);
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${certificateFilename(data)}"`,
    },
  });
}
