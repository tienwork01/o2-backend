/*
  Warnings:

  - You are about to drop the column `created_at` on the `purchasing_service_configurations` table. All the data in the column will be lost.
  - You are about to drop the column `updated_at` on the `purchasing_service_configurations` table. All the data in the column will be lost.
  - You are about to drop the column `uom_name` on the `purchasing_service_stock_limits` table. All the data in the column will be lost.
  - You are about to drop the column `warehouse_name` on the `purchasing_service_stock_limits` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "purchasing_service_stock_limits" DROP COLUMN "uom_name",
DROP COLUMN "warehouse_name",
ALTER COLUMN "sellable_days" DROP NOT NULL,
ALTER COLUMN "sellable_days" DROP DEFAULT;

-- AddForeignKey
ALTER TABLE "purchasing_service_stock_limits" ADD CONSTRAINT "purchasing_service_stock_limits_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "purchasing_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchasing_service_stock_limits" ADD CONSTRAINT "purchasing_service_stock_limits_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "purchasing_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
