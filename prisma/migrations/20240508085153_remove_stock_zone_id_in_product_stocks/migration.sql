/*
  Warnings:

  - You are about to drop the column `stock_zone_id` on the `warehouse_service_product_stocks` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "warehouse_service_product_stocks" DROP CONSTRAINT "warehouse_service_product_stocks_stock_zone_id_fkey";

-- AlterTable
ALTER TABLE "warehouse_service_product_stocks" DROP COLUMN "stock_zone_id";
