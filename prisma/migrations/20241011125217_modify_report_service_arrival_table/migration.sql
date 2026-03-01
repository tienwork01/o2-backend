/*
  Warnings:

  - You are about to drop the column `eighteens` on the `report_service_arrivals` table. All the data in the column will be lost.
  - You are about to drop the column `eights` on the `report_service_arrivals` table. All the data in the column will be lost.
  - You are about to drop the column `elevens` on the `report_service_arrivals` table. All the data in the column will be lost.
  - You are about to drop the column `fifteens` on the `report_service_arrivals` table. All the data in the column will be lost.
  - You are about to drop the column `fourteens` on the `report_service_arrivals` table. All the data in the column will be lost.
  - You are about to drop the column `nines` on the `report_service_arrivals` table. All the data in the column will be lost.
  - You are about to drop the column `nineteens` on the `report_service_arrivals` table. All the data in the column will be lost.
  - You are about to drop the column `sevens` on the `report_service_arrivals` table. All the data in the column will be lost.
  - You are about to drop the column `seventeens` on the `report_service_arrivals` table. All the data in the column will be lost.
  - You are about to drop the column `sixteens` on the `report_service_arrivals` table. All the data in the column will be lost.
  - You are about to drop the column `tens` on the `report_service_arrivals` table. All the data in the column will be lost.
  - You are about to drop the column `thirteens` on the `report_service_arrivals` table. All the data in the column will be lost.
  - You are about to drop the column `twelves` on the `report_service_arrivals` table. All the data in the column will be lost.
  - You are about to drop the column `twenties` on the `report_service_arrivals` table. All the data in the column will be lost.
  - You are about to drop the column `twentyOnes` on the `report_service_arrivals` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "report_service_arrivals" 
DROP COLUMN "eighteens",
DROP COLUMN "eights",
DROP COLUMN "elevens",
DROP COLUMN "fifteens",
DROP COLUMN "fourteens",
DROP COLUMN "nines",
DROP COLUMN "nineteens",
DROP COLUMN "sevens",
DROP COLUMN "seventeens",
DROP COLUMN "sixteens",
DROP COLUMN "tens",
DROP COLUMN "thirteens",
DROP COLUMN "twelves",
DROP COLUMN "twenties",
DROP COLUMN "twentyOnes",
ADD COLUMN     "branch_id" INTEGER,
ADD COLUMN     "count" INTEGER DEFAULT 0,
ADD COLUMN     "group_id" INTEGER,
ADD COLUMN     "time" INTEGER,
ALTER COLUMN "branch_name" DROP NOT NULL;
