import { redirect } from "next/navigation";
import { getFreshSession } from "@/lib/current-user";
import { getPhishingCertificate } from "@/lib/certificate-data";
import CertificateView from "@/components/certificate/CertificateView";

// Phishing farkındalık eğitimi sertifikası (dil/marka şirkete göre).
export default async function CertificatePage() {
  const session = await getFreshSession();
  if (!session) redirect("/login");

  const data = await getPhishingCertificate(session.userId);
  if (!data) redirect("/dashboard");

  return <CertificateView data={data} downloadHref="/api/certificate" />;
}
