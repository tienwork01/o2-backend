/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "clinic_service_prescription_items" ADD COLUMN     "components" JSONB;

-- AlterTable
ALTER TABLE "product_service_combos" ADD COLUMN     "is_default" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "item_line_id" INTEGER;

-- AlterTable
ALTER TABLE "order_service_items" ADD COLUMN     "components" JSONB;
