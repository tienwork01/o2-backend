/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "promotion_service_product_id_conditions" ADD COLUMN     "creator_id" INTEGER,
ADD COLUMN     "creator_name" TEXT;
