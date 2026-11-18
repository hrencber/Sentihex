-- AlterTable
ALTER TABLE "Company" ADD COLUMN     "language" TEXT NOT NULL DEFAULT 'TR';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "departmentId" TEXT;

-- CreateTable
CREATE TABLE "Department" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "nameTr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "isGeneral" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Training" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "language" TEXT NOT NULL,
    "mandatory" BOOLEAN NOT NULL DEFAULT true,
    "dueDate" TIMESTAMP(3),
    "published" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Training_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrainingDepartment" (
    "trainingId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,

    CONSTRAINT "TrainingDepartment_pkey" PRIMARY KEY ("trainingId","departmentId")
);

-- CreateTable
CREATE TABLE "TrainingVideo" (
    "id" TEXT NOT NULL,
    "trainingId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "blobPathname" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "durationSec" INTEGER,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TrainingVideo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrainingVideoProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "videoId" TEXT NOT NULL,
    "positionSec" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "maxSec" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "watchedPct" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrainingVideoProgress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Department_key_key" ON "Department"("key");

-- CreateIndex
CREATE INDEX "Training_language_published_idx" ON "Training"("language", "published");

-- CreateIndex
CREATE INDEX "TrainingDepartment_departmentId_idx" ON "TrainingDepartment"("departmentId");

-- CreateIndex
CREATE INDEX "TrainingVideo_trainingId_idx" ON "TrainingVideo"("trainingId");

-- CreateIndex
CREATE INDEX "TrainingVideoProgress_videoId_idx" ON "TrainingVideoProgress"("videoId");

-- CreateIndex
CREATE UNIQUE INDEX "TrainingVideoProgress_userId_videoId_key" ON "TrainingVideoProgress"("userId", "videoId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingDepartment" ADD CONSTRAINT "TrainingDepartment_trainingId_fkey" FOREIGN KEY ("trainingId") REFERENCES "Training"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingDepartment" ADD CONSTRAINT "TrainingDepartment_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingVideo" ADD CONSTRAINT "TrainingVideo_trainingId_fkey" FOREIGN KEY ("trainingId") REFERENCES "Training"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingVideoProgress" ADD CONSTRAINT "TrainingVideoProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingVideoProgress" ADD CONSTRAINT "TrainingVideoProgress_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "TrainingVideo"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ── Veri: sabit departmanlar (TR/EN) ───────────────────────────────────────────
INSERT INTO "Department" ("id", "key", "nameTr", "nameEn", "isGeneral", "sortOrder") VALUES
  ('dep_general',        'general',        'Genel',               'General',                true,  0),
  ('dep_finance',        'finance',        'Finans',              'Finance',                false, 1),
  ('dep_collections',    'collections',    'Tahsilat',            'Collections',            false, 2),
  ('dep_customer_care',  'customer-care',  'Müşteri Hizmetleri',  'Customer Care',          false, 3),
  ('dep_sales',          'sales',          'Satış',               'Sales',                  false, 4),
  ('dep_technical',      'technical-team', 'Teknik Ekip',         'Technical Team',         false, 5),
  ('dep_it',             'it',             'Bilgi Teknolojileri', 'IT',                     false, 6),
  ('dep_hr',             'hr',             'İnsan Kaynakları',    'HR',                     false, 7),
  ('dep_admin_affairs',  'admin-affairs',  'İdari İşler',         'Administrative Affairs', false, 8)
ON CONFLICT ("key") DO NOTHING;

-- ── Veri: mevcut serbest metin departmanları eşle (büyük/küçük harf duyarsız, TR/EN ad veya anahtar) ──
UPDATE "User" u SET "departmentId" = d."id"
FROM "Department" d
WHERE u."departmentId" IS NULL
  AND u."department" IS NOT NULL
  AND lower(trim(u."department")) IN (lower(d."key"), lower(d."nameTr"), lower(d."nameEn"));
