-- AlterTable
ALTER TABLE "product_service_products" ADD COLUMN     "brand_id" INTEGER,
ADD COLUMN     "dosage_unit_id" INTEGER;

-- AddForeignKey
ALTER TABLE "product_service_products" ADD CONSTRAINT "product_service_products_dosage_unit_id_fkey" FOREIGN KEY ("dosage_unit_id") REFERENCES "product_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_products" ADD CONSTRAINT "product_service_products_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "product_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
