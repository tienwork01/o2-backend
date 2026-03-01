/*
  Warnings:

  - A unique constraint covering the columns `[sku]` on the table `product_service_products` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "product_service_products" ALTER COLUMN "avatar_url" DROP NOT NULL,
ALTER COLUMN "sku" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "product_service_products_sku_key" ON "product_service_products"("sku");
