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


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_SPECIAL_CONSUMABLES';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_SPECIAL_CONSUMABLE';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_SPECIAL_CONSUMABLE';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_SPECIAL_CONSUMABLE';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_SPECIAL_CONSUMABLES';
ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_SPECIAL_CONSUMABLES';


-- CreateTable
CREATE TABLE "product_service_special_consumable_groups" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_special_consumable_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_service_special_consumable_products" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "special_consumable_group_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_special_consumable_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_service_special_consumable_items" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "special_consumable_group_id" INTEGER NOT NULL,
    "product_consumable_id" INTEGER NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_special_consumable_items_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "product_service_special_consumable_products" ADD CONSTRAINT "product_service_special_consumable_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_service_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_special_consumable_products" ADD CONSTRAINT "product_service_special_consumable_products_special_consum_fkey" FOREIGN KEY ("special_consumable_group_id") REFERENCES "product_service_special_consumable_groups"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_special_consumable_items" ADD CONSTRAINT "product_service_special_consumable_items_special_consumabl_fkey" FOREIGN KEY ("special_consumable_group_id") REFERENCES "product_service_special_consumable_groups"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_special_consumable_items" ADD CONSTRAINT "product_service_special_consumable_items_product_consumabl_fkey" FOREIGN KEY ("product_consumable_id") REFERENCES "product_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

