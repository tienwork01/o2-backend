/*
  Warnings:

  - Added the required column `customer_id` to the `report_service_new_customers` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "report_service_new_customers" ADD COLUMN     "customer_id" INTEGER NOT NULL;

-- RenameIndex
ALTER INDEX "report_service_revenue_entries_platform_id_report_service_r_key" RENAME TO "report_service_revenue_entries_platform_id_report_id_paymen_key";
