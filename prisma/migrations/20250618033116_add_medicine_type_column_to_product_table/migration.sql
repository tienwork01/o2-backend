/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "MedicineType" AS ENUM ('C', 'H', 'N', 'Y');

-- AlterTable
ALTER TABLE "product_service_products" ADD COLUMN     "medicine_type" "MedicineType";
