/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "CategoryType" ADD VALUE 'product_active_ingredient';

-- AlterEnum
ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_PRODUCT_ACTIVE_INGREDIENTS';

-- CreateTable
CREATE TABLE "product_service_products_on_active_ingredients" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "active_ingredient_id" INTEGER NOT NULL,

    CONSTRAINT "product_service_products_on_active_ingredients_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "product_service_products_on_active_ingredients_product_id_a_key" ON "product_service_products_on_active_ingredients"("product_id", "active_ingredient_id", "platform_id");

-- AddForeignKey
ALTER TABLE "product_service_products_on_active_ingredients" ADD CONSTRAINT "product_service_products_on_active_ingredients_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_service_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_products_on_active_ingredients" ADD CONSTRAINT "product_service_products_on_active_ingredients_active_ingr_fkey" FOREIGN KEY ("active_ingredient_id") REFERENCES "product_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
