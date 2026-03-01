/*
  Warnings:

  - You are about to drop the column `conversion_rate` on the `report_service_company_sources` table. All the data in the column will be lost.
  - You are about to drop the column `conversion_rate` on the `report_service_contact_channels` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "report_service_company_sources" DROP COLUMN "conversion_rate";

-- AlterTable
ALTER TABLE "report_service_contact_channels" DROP COLUMN "conversion_rate";
