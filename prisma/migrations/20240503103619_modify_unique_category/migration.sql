/*
  Warnings:

  - A unique constraint covering the columns `[platform_id,name,category_type,metadata]` on the table `category_service_categories` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "category_service_categories_platform_id_name_category_type_key";

-- CreateIndex
CREATE UNIQUE INDEX "category_service_categories_platform_id_name_category_type__key" ON "category_service_categories"("platform_id", "name", "category_type", "metadata");
