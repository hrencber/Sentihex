-- CreateTable
CREATE TABLE "BuiltinTraining" (
    "key" TEXT NOT NULL,
    "videoTrPath" TEXT,
    "videoTrSec" INTEGER,
    "videoEnPath" TEXT,
    "videoEnSec" INTEGER,
    "dueDate" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BuiltinTraining_pkey" PRIMARY KEY ("key")
);


-- Varsayılan kayıt
INSERT INTO "BuiltinTraining" ("key", "updatedAt") VALUES ('phishing-awareness', CURRENT_TIMESTAMP) ON CONFLICT ("key") DO NOTHING;
