/*
  Warnings:

  - Added the required column `date` to the `report_service_product_repurchase_reminders` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "report_service_product_repurchase_reminders" ADD COLUMN     "date" TIMESTAMP(3) NOT NULL;
