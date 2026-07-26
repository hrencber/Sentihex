-- CreateEnum
CREATE TYPE "SmtpEncryption" AS ENUM ('TLS', 'SSL', 'STARTTLS');

-- CreateEnum
CREATE TYPE "SmtpAuthMethod" AS ENUM ('PASSWORD', 'OAUTH2');

-- CreateTable
CREATE TABLE "CompanySmtp" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "smtpHost" TEXT NOT NULL,
    "smtpPort" INTEGER NOT NULL DEFAULT 587,
    "smtpUsername" TEXT NOT NULL,
    "smtpPassword" TEXT NOT NULL,
    "smtpEncryption" "SmtpEncryption" NOT NULL DEFAULT 'TLS',
    "smtpAuthMethod" "SmtpAuthMethod" NOT NULL DEFAULT 'PASSWORD',
    "smtpFromName" TEXT,
    "smtpFromEmail" TEXT NOT NULL,
    "smtpEnabled" BOOLEAN NOT NULL DEFAULT false,
    "smtpTestedAt" TIMESTAMP(3),
    "smtpTestResult" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanySmtp_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CompanySmtp_companyId_key" ON "CompanySmtp"("companyId");

-- CreateIndex
CREATE INDEX "CompanySmtp_companyId_idx" ON "CompanySmtp"("companyId");

-- AddForeignKey
ALTER TABLE "CompanySmtp" ADD CONSTRAINT "CompanySmtp_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
