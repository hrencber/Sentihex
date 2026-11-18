import { redirect } from "next/navigation";
import { getFreshSession } from "@/lib/current-user";
import { getTrainingCertificate } from "@/lib/certificate-data";
import CertificateView from "@/components/certificate/CertificateView";

// Video eğitimi sertifikası — eğitimin adıyla, şirkete göre TR (Waternet) / EN (Purunity).
export default async function TrainingCertificatePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getFreshSession();
  if (!session) redirect("/login");
  const { id } = await params;

  const data = await getTrainingCertificate(session.userId, id);
  if (!data) redirect(`/trainings/${id}`);

  return <CertificateView data={data} downloadHref={`/api/certificate?training=${encodeURIComponent(id)}`} />;
}
