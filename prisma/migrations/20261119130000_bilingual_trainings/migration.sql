-- AlterTable
ALTER TABLE "Training" ADD COLUMN     "descriptionEn" TEXT,
ADD COLUMN     "titleEn" TEXT;

-- AlterTable
ALTER TABLE "TrainingVideo" ADD COLUMN     "language" TEXT NOT NULL DEFAULT 'TR';


-- Veri: mevcut İngilizce eğitimlerin metinleri İngilizce alanlara, videoların dili eğitimin diline
UPDATE "Training" SET "titleEn" = "title", "descriptionEn" = "description" WHERE "language" = 'EN';
UPDATE "TrainingVideo" v SET "language" = t."language" FROM "Training" t WHERE t."id" = v."trainingId" AND t."language" IN ('TR', 'EN');
