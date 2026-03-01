-- DropForeignKey
ALTER TABLE "warehouse_service_import_transactions" DROP CONSTRAINT "warehouse_service_import_transactions_stock_zone_id_fkey";

-- AlterTable
ALTER TABLE "warehouse_service_import_transactions" ALTER COLUMN "stock_zone_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "warehouse_service_import_transactions" ADD CONSTRAINT "warehouse_service_import_transactions_stock_zone_id_fkey" FOREIGN KEY ("stock_zone_id") REFERENCES "warehouse_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
