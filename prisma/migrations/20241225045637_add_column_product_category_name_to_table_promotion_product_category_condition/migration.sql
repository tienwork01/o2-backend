/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `product_category_name` to the `promotion_service_product_category_conditions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "promotion_service_product_category_conditions" ADD COLUMN     "product_category_name" TEXT NOT NULL;