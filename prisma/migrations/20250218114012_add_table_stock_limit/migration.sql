/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_STOCK_LIMITS';

-- CreateTable
CREATE TABLE "purchasing_service_stock_limits" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "product_name" TEXT NOT NULL,
    "uom_id" INTEGER,
    "uom_name" TEXT,
    "sku" TEXT NOT NULL,
    "warehouse_id" INTEGER NOT NULL,
    "warehouse_name" TEXT NOT NULL,
    "sold_quantity" INTEGER NOT NULL DEFAULT 0,
    "physical_quantity" INTEGER NOT NULL DEFAULT 0,
    "quantity_to_export" INTEGER NOT NULL DEFAULT 0,
    "quantity_to_import" INTEGER NOT NULL DEFAULT 0,
    "sellable_days" INTEGER NOT NULL DEFAULT 0,
    "date" DATE NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "purchasing_service_stock_limits_pkey" PRIMARY KEY ("id")
);

