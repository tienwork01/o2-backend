/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_INVOICE_PRODUCTS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_INVOICE_PRODUCTS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_INVOICE_PRODUCT';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_INVOICE_PRODUCTS';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_INVOICE_PRODUCT';

-- AlterTable
ALTER TABLE "product_service_products" ADD COLUMN     "should_be_sent_to_misa" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "integration_service_electronic_invoice_items" ADD COLUMN     "should_be_sent_to_misa" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "integration_service_electronic_invoice_product_logs" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "created_by_id" INTEGER NOT NULL,
    "created_by_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_service_electronic_invoice_product_logs_pkey" PRIMARY KEY ("id")
);
