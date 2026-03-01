-- DropForeignKey
ALTER TABLE "report_service_warehouse_inventory_barcodes" DROP CONSTRAINT "report_service_warehouse_inventory_barcodes_inventory_id_fkey";

-- DropForeignKey
ALTER TABLE "report_service_warehouse_inventory_transfers" DROP CONSTRAINT "report_service_warehouse_inventory_transfers_inventory_id_fkey";

-- CreateIndex
CREATE INDEX "report_service_warehouse_inventories_date_idx" ON "report_service_warehouse_inventories"("date");

-- CreateIndex
CREATE INDEX "report_service_warehouse_inventories_date_warehouse_id_idx" ON "report_service_warehouse_inventories"("date", "warehouse_id");

-- CreateIndex
CREATE INDEX "report_service_warehouse_inventories_date_warehouse_id_prod_idx" ON "report_service_warehouse_inventories"("date", "warehouse_id", "product_id");

-- CreateIndex
CREATE INDEX "report_service_warehouse_inventories_is_active_idx" ON "report_service_warehouse_inventories"("is_active");

-- CreateIndex
CREATE INDEX "report_service_warehouse_inventory_barcodes_inventory_id_idx" ON "report_service_warehouse_inventory_barcodes"("inventory_id");

-- CreateIndex
CREATE INDEX "report_service_warehouse_inventory_transfers_inventory_id_idx" ON "report_service_warehouse_inventory_transfers"("inventory_id");

-- AddForeignKey
ALTER TABLE "report_service_warehouse_inventory_transfers" ADD CONSTRAINT "report_service_warehouse_inventory_transfers_inventory_id_fkey" FOREIGN KEY ("inventory_id") REFERENCES "report_service_warehouse_inventories"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_service_warehouse_inventory_barcodes" ADD CONSTRAINT "report_service_warehouse_inventory_barcodes_inventory_id_fkey" FOREIGN KEY ("inventory_id") REFERENCES "report_service_warehouse_inventories"("id") ON DELETE NO ACTION ON UPDATE CASCADE;
