-- AddForeignKey
ALTER TABLE "warehouse_service_import_transactions" ADD CONSTRAINT "warehouse_service_import_transactions_stock_zone_id_fkey" FOREIGN KEY ("stock_zone_id") REFERENCES "warehouse_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
