/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "auth_service_users" ADD COLUMN     "prescription_interconnect_code" TEXT,
ADD COLUMN     "prescription_interconnect_password" TEXT;

ALTER TABLE "integration_service_prescriptions" ADD COLUMN     "customer_address" TEXT;