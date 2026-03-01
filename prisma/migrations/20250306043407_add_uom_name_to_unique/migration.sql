
-- DropIndex
DROP INDEX "report_service_revenue_by_products_platform_id_date_sku_bra_key";
-- CreateIndex
CREATE UNIQUE INDEX "report_service_revenue_by_products_platform_id_date_sku_bra_key" ON "report_service_revenue_by_products"("platform_id", "date", "sku", "branch_name", "group_name", "vat_rate", "selling_price", "uom_name");
