/*
  Warnings:

  - You are about to alter the column `average_completion_time` on the `product_service_products` table. The data in that column could be lost. The data in that column will be cast from `Decimal(65,30)` to `DoublePrecision`.
  - You are about to alter the column `average_completion_time` on the `report_service_clinic_usages` table. The data in that column could be lost. The data in that column will be cast from `Decimal(65,30)` to `DoublePrecision`.

*/
-- AlterTable
ALTER TABLE "product_service_products" ALTER COLUMN "average_completion_time" SET DATA TYPE DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "report_service_clinic_usages" ALTER COLUMN "average_completion_time" SET DATA TYPE DOUBLE PRECISION;
