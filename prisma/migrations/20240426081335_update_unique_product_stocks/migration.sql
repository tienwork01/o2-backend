/*
  Warnings:

  - A unique constraint covering the columns `[platform_id,product_id,warehouse_id]` on the table `warehouse_service_product_stocks` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "warehouse_service_product_stocks_platform_id_product_id_war_key" ON "warehouse_service_product_stocks"("platform_id", "product_id", "warehouse_id");
