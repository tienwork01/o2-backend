/*
  Warnings:

  - A unique constraint covering the columns `[platform_id,parent_id,name]` on the table `product_service_product_category` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "product_service_product_category_platform_id_parent_id_name_key" ON "product_service_product_category"("platform_id", "parent_id", "name");
