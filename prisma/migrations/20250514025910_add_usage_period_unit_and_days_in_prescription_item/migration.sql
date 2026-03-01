/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "UsagePeriodUnit" AS ENUM ('WEEK', 'MONTH');

-- AlterTable
ALTER TABLE "clinic_service_prescription_items" ADD COLUMN     "usage_days_per_period" INTEGER DEFAULT 7,
ADD COLUMN     "usage_period_unit" "UsagePeriodUnit" DEFAULT 'WEEK';
