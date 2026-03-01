/*
  Warnings:

  - You are about to drop the column `promotionStatus` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - You are about to drop the column `promotionType` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `promotion_type` to the `promotion_service_promotions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
ALTER TYPE "CategoryType" ADD VALUE 'supplier';

-- AlterEnum
ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_PRODUCT_SUPPLIERS';

-- AlterTable
ALTER TABLE "product_service_products" ADD COLUMN     "supplier_id" INTEGER;

-- AddForeignKey
ALTER TABLE "product_service_products" ADD CONSTRAINT "product_service_products_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "product_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
