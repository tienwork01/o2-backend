/*
  Warnings:

  - A unique constraint covering the columns `[platform_id,request_id,line_item_id]` on the table `warehouse_service_export_request_items` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[platform_id,transaction_id,item_line_id]` on the table `warehouse_service_export_transaction_items` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "warehouse_service_export_request_items_platform_id_request__key" ON "warehouse_service_export_request_items"("platform_id", "request_id", "line_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "warehouse_service_export_transaction_items_platform_id_tran_key" ON "warehouse_service_export_transaction_items"("platform_id", "transaction_id", "item_line_id");
