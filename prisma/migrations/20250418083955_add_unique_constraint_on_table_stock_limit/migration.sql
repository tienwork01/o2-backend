/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[product_id,warehouse_id,date,platform_id]` on the table `purchasing_service_stock_limits` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "purchasing_service_stock_limits_product_id_warehouse_id_dat_key" ON "purchasing_service_stock_limits"("product_id", "warehouse_id", "date", "platform_id");
