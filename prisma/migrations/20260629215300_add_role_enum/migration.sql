-- CreateEnum
CREATE TYPE "Role" AS ENUM ('FOUNDER', 'ADMIN', 'USER');

-- Migrate existing data: EMPLOYEE -> USER, ADMIN stays ADMIN
ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "User" ALTER COLUMN "role" TYPE "Role" USING (
  CASE "role"
    WHEN 'FOUNDER' THEN 'FOUNDER'::"Role"
    WHEN 'ADMIN' THEN 'ADMIN'::"Role"
    WHEN 'EMPLOYEE' THEN 'USER'::"Role"
    ELSE 'USER'::"Role"
  END
);
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'USER';

-- Promote admin@sirket.com to FOUNDER
UPDATE "User" SET "role" = 'FOUNDER' WHERE "email" = 'admin@sirket.com';
