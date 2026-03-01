/*
  Warnings:

  - The values [BFF_GET_SPECIAL_CONSUMABLES] on the enum `PermissionNameType` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `product_consumable_id` on the `product_service_special_consumable_items` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "ProductServiceConsumableFormula" AS ENUM ('SUM', 'MIN', 'MAX', 'AVERAGE');

-- AlterEnum
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_CONSUMABLE_TYPES';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_CONSUMABLE_TYPE';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_CONSUMABLE_TYPE';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_CONSUMABLE_TYPE';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_CONSUMABLE_TYPES';

-- DropForeignKey
ALTER TABLE "product_service_product_consumable_items" DROP CONSTRAINT "product_service_product_consumable_items_product_consumabl_fkey";

-- DropForeignKey
ALTER TABLE "product_service_products" DROP CONSTRAINT "product_service_products_consumable_id_fkey";

-- DropForeignKey
ALTER TABLE "product_service_special_consumable_items" DROP CONSTRAINT "product_service_special_consumable_items_product_consumabl_fkey";

-- AlterTable
ALTER TABLE "product_service_product_consumable_items" ADD COLUMN     "consumable_type_id" INTEGER,
ALTER COLUMN "product_consumable_id" DROP NOT NULL,
ALTER COLUMN "quantity" SET DATA TYPE DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "product_service_special_consumable_items" DROP COLUMN "product_consumable_id",
ADD COLUMN     "consumable_type_id" INTEGER;

-- CreateTable
CREATE TABLE "product_service_consumable_types" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "consumer_unit_id" INTEGER,
    "quantity_per_customer" DOUBLE PRECISION,
    "formula" "ProductServiceConsumableFormula",
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_consumable_types_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "product_service_consumable_types" ADD CONSTRAINT "product_service_consumable_types_consumer_unit_id_fkey" FOREIGN KEY ("consumer_unit_id") REFERENCES "product_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_product_consumable_items" ADD CONSTRAINT "product_service_product_consumable_items_consumable_type_i_fkey" FOREIGN KEY ("consumable_type_id") REFERENCES "product_service_consumable_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_product_consumable_items" ADD CONSTRAINT "product_service_product_consumable_items_product_consumabl_fkey" FOREIGN KEY ("product_consumable_id") REFERENCES "product_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_special_consumable_items" ADD CONSTRAINT "product_service_special_consumable_items_consumable_type_i_fkey" FOREIGN KEY ("consumable_type_id") REFERENCES "product_service_consumable_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;
