/*
  Warnings:

  - You are about to drop the column `promotionStatus` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - You are about to drop the column `promotionType` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `promotion_type` to the `promotion_service_promotions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CategoryType" ADD VALUE 'product_pathology';
ALTER TYPE "CategoryType" ADD VALUE 'product_benefit';
ALTER TYPE "CategoryType" ADD VALUE 'product_distribution_channel';

-- AlterTable
ALTER TABLE "product_service_products" ADD COLUMN     "distribution_channel_id" INTEGER;

-- CreateTable
CREATE TABLE "product_service_product_pathologies" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "pathology_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_product_pathologies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_service_product_benefits" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "benefit_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_product_benefits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "product_service_product_pathologies_product_id_pathology_id_key" ON "product_service_product_pathologies"("product_id", "pathology_id", "platform_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_service_product_benefits_product_id_benefit_id_plat_key" ON "product_service_product_benefits"("product_id", "benefit_id", "platform_id");

-- AddForeignKey
ALTER TABLE "product_service_products" ADD CONSTRAINT "product_service_products_distribution_channel_id_fkey" FOREIGN KEY ("distribution_channel_id") REFERENCES "product_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_product_pathologies" ADD CONSTRAINT "product_service_product_pathologies_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_service_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_product_pathologies" ADD CONSTRAINT "product_service_product_pathologies_pathology_id_fkey" FOREIGN KEY ("pathology_id") REFERENCES "product_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_product_benefits" ADD CONSTRAINT "product_service_product_benefits_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_service_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_product_benefits" ADD CONSTRAINT "product_service_product_benefits_benefit_id_fkey" FOREIGN KEY ("benefit_id") REFERENCES "product_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
