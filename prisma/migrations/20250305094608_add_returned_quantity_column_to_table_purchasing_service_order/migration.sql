/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/

-- AlterTable
ALTER TABLE "purchasing_service_order_items" ADD COLUMN     "returned_quantity" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "actual_amount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "actual_percent" DOUBLE PRECISION NOT NULL DEFAULT 0;
