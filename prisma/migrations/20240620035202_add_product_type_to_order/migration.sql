/*
  Warnings:

  - Added the required column `product_type_id` to the `order_service_items` table without a default value. This is not possible if the table is not empty.
  - Added the required column `product_type_name` to the `order_service_items` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "order_service_items" ADD COLUMN     "product_type_id" INTEGER NOT NULL,
ADD COLUMN     "product_type_name" TEXT NOT NULL;
