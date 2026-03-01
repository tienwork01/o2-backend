/*
  Warnings:

  - You are about to drop the column `branch_id` on the `report_service_company_sources` table. All the data in the column will be lost.
  - You are about to drop the column `branch_name` on the `report_service_company_sources` table. All the data in the column will be lost.
  - You are about to drop the column `branch_id` on the `report_service_contact_channels` table. All the data in the column will be lost.
  - You are about to drop the column `branch_name` on the `report_service_contact_channels` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "report_service_company_sources_branch_id_platform_id_idx";

-- DropIndex
DROP INDEX "report_service_contact_channels_branch_id_platform_id_idx";

-- AlterTable
ALTER TABLE "report_service_company_sources" DROP COLUMN "branch_id",
DROP COLUMN "branch_name";

-- AlterTable
ALTER TABLE "report_service_contact_channels" DROP COLUMN "branch_id",
DROP COLUMN "branch_name";
