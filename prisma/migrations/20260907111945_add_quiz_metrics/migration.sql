-- AlterTable
ALTER TABLE "PhishingAttempt" ADD COLUMN     "startedAt" TIMESTAMP(3),
ADD COLUMN     "durationSec" INTEGER,
ADD COLUMN     "tabSwitches" INTEGER NOT NULL DEFAULT 0;
