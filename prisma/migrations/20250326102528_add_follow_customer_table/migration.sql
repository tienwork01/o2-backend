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


ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_FOLLOWED_CUSTOMERS';
ALTER TYPE "PermissionNameType" ADD VALUE 'FOLLOW_CUSTOMER';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_FOLLOWED_CUSTOMERS';

-- CreateTable
CREATE TABLE "customer_service_followed_customers" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "staff_id" INTEGER NOT NULL,
    "staff_name" TEXT NOT NULL,
    "staff_phone" TEXT NOT NULL,
    "staff_avatar" TEXT,
    "note" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_service_followed_customers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "customer_service_followed_customers_customer_id_staff_id_idx" ON "customer_service_followed_customers"("customer_id", "staff_id");
