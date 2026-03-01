/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "PurchasingOrderStatus" AS ENUM ('DRAFT', 'PARTIAL_IMPORTED', 'IMPORTED', 'SENT', 'CANCELED');

-- CreateEnum
CREATE TYPE "PurchasingOrderType" AS ENUM ('PO', 'POR');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_PURCHASING_ORDERS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_PURCHASING_ORDER';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_PURCHASING_ORDER';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_PURCHASING_ORDER';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_PURCHASING_ORDERS';

-- CreateTable
CREATE TABLE "purchasing_service_orders" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "status" "PurchasingOrderStatus" NOT NULL,
    "orderType" "PurchasingOrderType" NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "supplier_id" INTEGER NOT NULL,
    "warehouse_id" INTEGER NOT NULL,
    "note" TEXT,
    "total_amount" BIGINT NOT NULL,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "purchasing_service_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchasing_service_order_items" (
    "id" SERIAL NOT NULL,
    "order_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "product_name" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "uom_id" INTEGER NOT NULL,
    "vat_id" INTEGER NOT NULL,
    "vat_name" TEXT NOT NULL,
    "vat_rate" DOUBLE PRECISION NOT NULL,
    "actual_price" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "selling_price" INTEGER NOT NULL,
    "item_line_id" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "purchasing_service_order_items_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "purchasing_service_orders" ADD CONSTRAINT "purchasing_service_orders_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "purchasing_service_suppliers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchasing_service_orders" ADD CONSTRAINT "purchasing_service_orders_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "purchasing_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchasing_service_order_items" ADD CONSTRAINT "purchasing_service_order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "purchasing_service_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchasing_service_order_items" ADD CONSTRAINT "purchasing_service_order_items_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "purchasing_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
