/*
  Warnings:

  - You are about to drop the `Setting` table. If the table is not empty, all the data it contains will be lost.
  - Made the column `deadline` on table `Company` required. This step will fail if there are existing NULL values in that column.

*/

-- 1) Assign a default deadline to any company that currently has NULL
UPDATE "Company"
SET deadline = COALESCE(
  (SELECT value::timestamptz FROM "Setting" WHERE key = 'training_deadline'),
  NOW() + INTERVAL '30 days'
)
WHERE deadline IS NULL;

-- 2) Now make the column required
ALTER TABLE "Company" ALTER COLUMN "deadline" SET NOT NULL;

-- 3) Drop the Setting table (no longer needed — deadlines are now per-company only)
DROP TABLE "Setting";
