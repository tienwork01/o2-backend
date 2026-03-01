/*
  Warnings:

  - You are about to drop the column `avatar_url` on the `product_service_products` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `product_service_products` table. All the data in the column will be lost.
  - You are about to drop the column `tax` on the `product_service_products` table. All the data in the column will be lost.
  - You are about to drop the column `unit_id` on the `product_service_products` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[platform_id,name]` on the table `product_service_product_types` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `image_url` to the `product_service_products` table without a default value. This is not possible if the table is not empty.
  - Added the required column `uom_id` to the `product_service_products` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "product_service_products" DROP COLUMN "avatar_url",
DROP COLUMN "status",
DROP COLUMN "tax",
DROP COLUMN "unit_id",
ADD COLUMN     "image_url" TEXT NOT NULL,
ADD COLUMN     "uom_id" INTEGER NOT NULL;

-- CreateTable
CREATE TABLE "product_service_categories" (
    "id" INTEGER NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "address" TEXT,
    "color" VARCHAR(20),
    "category_type" "CategoryType" NOT NULL,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "product_service_product_types_platform_id_name_key" ON "product_service_product_types"("platform_id", "name");

-- CreateIndex
CREATE INDEX "product_service_products_platform_id_sku_idx" ON "product_service_products"("platform_id", "sku");

-- AddForeignKey
ALTER TABLE "product_service_products" ADD CONSTRAINT "product_service_products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "product_service_product_category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_products" ADD CONSTRAINT "product_service_products_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "product_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
