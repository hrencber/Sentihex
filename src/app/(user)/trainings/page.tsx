import { redirect } from "next/navigation";

// Eğitimler artık sol paneldeki "Eğitimlerim" listesinden açılıyor; ayrı bir
// özet (ilerleme halkası) sayfası yok. Eski bağlantılar Phishing eğitimine düşer.
export default function TrainingsIndex() {
  redirect("/dashboard");
}
