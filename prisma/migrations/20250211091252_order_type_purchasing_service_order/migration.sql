/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `orderType` to the `purchasing_service_orders` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "PurchasingOrderType" AS ENUM ('PO', 'POR');

-- AlterTable
ALTER TABLE "purchasing_service_orders" ADD COLUMN     "orderType" "PurchasingOrderType" NOT NULL;
