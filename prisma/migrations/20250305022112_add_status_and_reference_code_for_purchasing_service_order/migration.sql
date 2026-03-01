/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PurchasingOrderStatus" ADD VALUE 'EXPORTED';
ALTER TYPE "PurchasingOrderStatus" ADD VALUE 'WAITING_FOR_EXPORT';
ALTER TYPE "PurchasingOrderStatus" ADD VALUE 'PARTIALLY_EXPORTED_CLOSED';
ALTER TYPE "PurchasingOrderStatus" ADD VALUE 'PARTIALLY_EXPORTED_OPEN';
ALTER TYPE "PurchasingOrderStatus" ADD VALUE 'FULLY_EXPORTED';

-- AlterTable
ALTER TABLE "purchasing_service_orders" ADD COLUMN     "reference_code" TEXT;
