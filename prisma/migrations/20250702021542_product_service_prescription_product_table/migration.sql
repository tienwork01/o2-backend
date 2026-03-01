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


ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_PRESCRIPTION_PRODUCTS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_PRESCRIPTION_PRODUCTS';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_PRESCRIPTION_PRODUCT';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_PRESCRIPTION_PRODUCT_HISTORIES';

-- CreateTable
CREATE TABLE "product_service_prescription_products" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "creator_type" "CreatorType" NOT NULL,
    "creator_id" INTEGER,
    "creator_name" TEXT,
    "creator_title_id" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_prescription_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_service_prescription_product_histories" (
    "id" SERIAL NOT NULL,
    "prescription_product_id" INTEGER NOT NULL,
    "creator_type" "CreatorType" NOT NULL,
    "creator_id" INTEGER,
    "creator_name" TEXT,
    "creator_title_id" INTEGER,
    "message" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_prescription_product_histories_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "product_service_prescription_products" ADD CONSTRAINT "product_service_prescription_products_creator_title_id_fkey" FOREIGN KEY ("creator_title_id") REFERENCES "product_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_prescription_products" ADD CONSTRAINT "product_service_prescription_products_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "product_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_prescription_products" ADD CONSTRAINT "product_service_prescription_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_service_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_prescription_product_histories" ADD CONSTRAINT "product_service_prescription_product_histories_prescriptio_fkey" FOREIGN KEY ("prescription_product_id") REFERENCES "product_service_prescription_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;