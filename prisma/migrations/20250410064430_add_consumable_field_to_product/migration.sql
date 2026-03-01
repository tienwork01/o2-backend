/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


-- AlterTable
ALTER TABLE "product_service_products" ADD COLUMN     "consumable_id" INTEGER;

-- AddForeignKey
ALTER TABLE "product_service_products" ADD CONSTRAINT "product_service_products_consumable_id_fkey" FOREIGN KEY ("consumable_id") REFERENCES "product_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
