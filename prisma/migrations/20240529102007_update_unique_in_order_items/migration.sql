/*
  Warnings:

  - A unique constraint covering the columns `[platform_id,order_id,item_line_id]` on the table `order_service_items` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "order_service_items_order_id_item_line_id_key";

-- CreateIndex
CREATE UNIQUE INDEX "order_service_items_platform_id_order_id_item_line_id_key" ON "order_service_items"("platform_id", "order_id", "item_line_id");
