import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireFounder } from "@/lib/auth/authorization";
import SmtpSettingsForm from "./SmtpSettingsForm";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default async function CompanySmtpPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireFounder();
  const { id } = await params;

  const company = await prisma.company.findUnique({
    where: { id },
    select: { id: true, name: true },
  });
  if (!company) notFound();

  const smtpRecord = await prisma.companySmtp.findUnique({
    where: { companyId: id },
    select: {
      smtpHost: true,
      smtpPort: true,
      smtpUsername: true,
      smtpEncryption: true,
      smtpAuthMethod: true,
      smtpFromName: true,
      smtpFromEmail: true,
      smtpEnabled: true,
      smtpTestedAt: true,
      smtpTestResult: true,
      smtpPassword: true,
    },
  });

  const lang = session.language === "EN" ? "EN" : "TR";

  const initialData = smtpRecord
    ? {
        host: smtpRecord.smtpHost,
        port: smtpRecord.smtpPort,
        username: smtpRecord.smtpUsername,
        encryption: smtpRecord.smtpEncryption,
        authMethod: smtpRecord.smtpAuthMethod,
        fromName: smtpRecord.smtpFromName,
        fromEmail: smtpRecord.smtpFromEmail,
        enabled: smtpRecord.smtpEnabled,
        testedAt: smtpRecord.smtpTestedAt?.toISOString() ?? null,
        testResult: smtpRecord.smtpTestResult,
        hasPassword: !!smtpRecord.smtpPassword,
      }
    : null;

  return (
    <div className="p-8 max-w-2xl">
      <div className="mb-8">
        <Link
          href="/admin/companies"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          {lang === "EN" ? "Back to Companies" : "Şirketlere Dön"}
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">
          {lang === "EN" ? "SMTP Settings" : "SMTP Ayarları"}
        </h1>
        <p className="text-slate-500 mt-1">
          {lang === "EN"
            ? `Configure email delivery for ${company.name}`
            : `${company.name} için e-posta gönderimi yapılandırın`}
        </p>
      </div>

      <SmtpSettingsForm
        companyId={company.id}
        companyName={company.name}
        initialData={initialData}
        lang={lang}
        sessionEmail={session.email}
      />
    </div>
  );
}
