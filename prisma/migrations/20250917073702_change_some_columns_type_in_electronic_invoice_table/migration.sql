/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.

-- AlterTable
ALTER TABLE "integration_service_electronic_invoices" ALTER COLUMN "total_sale_amount" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "total_amount_without_vat" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "total_vat_amount" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "total_discount_amount" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "total_amount" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "total_sale_amount_other" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "total_vat_amount_other" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "total_amount_with_vat" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "total_amount_with_vat_oc" SET DATA TYPE DOUBLE PRECISION;

