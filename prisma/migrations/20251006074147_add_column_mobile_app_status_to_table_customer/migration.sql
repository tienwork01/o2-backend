/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "MobileAppStatus" AS ENUM ('NOT_INSTALLED', 'INSTALLED', 'DECLINED', 'UNINSTALLED');

-- AlterTable
ALTER TABLE "customer_service_customers" ADD COLUMN     "mobile_app_reason" TEXT,
ADD COLUMN     "mobile_app_status" "MobileAppStatus" NOT NULL DEFAULT 'NOT_INSTALLED';
