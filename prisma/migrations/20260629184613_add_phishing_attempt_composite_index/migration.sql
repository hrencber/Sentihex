-- CreateIndex
CREATE INDEX "PhishingAttempt_userId_completedAt_idx" ON "PhishingAttempt"("userId", "completedAt");
