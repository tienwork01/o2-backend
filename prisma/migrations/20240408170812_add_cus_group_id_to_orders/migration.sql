/*
  Warnings:

  - Added the required column `customer_group_id` to the `order_service_orders` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "order_service_orders" ADD COLUMN     "customer_group_id" INTEGER NOT NULL;
