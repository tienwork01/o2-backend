-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_ZONE_TRANSFERS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_ZONE_TRANSFER';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_ZONE_TRANSFER';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_ZONE_TRANSFERS';

-- AddForeignKey
ALTER TABLE "warehouse_service_zone_transfers" ADD CONSTRAINT "warehouse_service_zone_transfers_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouse_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_zone_transfers" ADD CONSTRAINT "warehouse_service_zone_transfers_exported_zone_id_fkey" FOREIGN KEY ("exported_zone_id") REFERENCES "warehouse_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_zone_transfers" ADD CONSTRAINT "warehouse_service_zone_transfers_imported_zone_id_fkey" FOREIGN KEY ("imported_zone_id") REFERENCES "warehouse_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_zone_transfer_items" ADD CONSTRAINT "warehouse_service_zone_transfer_items_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "warehouse_service_zone_transfers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_zone_transfer_items" ADD CONSTRAINT "warehouse_service_zone_transfer_items_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "warehouse_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_zone_transfer_barcodes" ADD CONSTRAINT "warehouse_service_zone_transfer_barcodes_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "warehouse_service_zone_transfer_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_zone_transfer_barcodes" ADD CONSTRAINT "warehouse_service_zone_transfer_barcodes_barcode_id_fkey" FOREIGN KEY ("barcode_id") REFERENCES "warehouse_service_barcodes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
