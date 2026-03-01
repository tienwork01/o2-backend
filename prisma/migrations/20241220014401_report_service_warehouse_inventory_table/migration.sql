/*
  Warnings:

  - You are about to drop the column `promotionStatus` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - You are about to drop the column `promotionType` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `promotion_type` to the `promotion_service_promotions` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "ReportTransferAction" AS ENUM ('EXPORT', 'IMPORT');

-- CreateTable
CREATE TABLE "report_service_warehouse_inventories" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "warehouse_id" INTEGER NOT NULL,
    "warehouse_name" TEXT NOT NULL,
    "product_id" INTEGER NOT NULL,
    "product_name" TEXT NOT NULL,
    "product_sku" TEXT NOT NULL,
    "total_quantity_import" INTEGER NOT NULL DEFAULT 0,
    "total_quantity_export" INTEGER NOT NULL DEFAULT 0,
    "beginning_quantity" INTEGER NOT NULL DEFAULT 0,
    "ending_quantity" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_warehouse_inventories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_warehouse_inventory_transfers" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "action" "ReportTransferAction" NOT NULL,
    "inventory_id" INTEGER NOT NULL,
    "type_id" INTEGER NOT NULL,
    "type_name" TEXT NOT NULL,
    "target_warehouse_id" INTEGER,
    "target_warehouse_name" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_warehouse_inventory_transfers_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "report_service_warehouse_inventory_transfers" ADD CONSTRAINT "report_service_warehouse_inventory_transfers_inventory_id_fkey" FOREIGN KEY ("inventory_id") REFERENCES "report_service_warehouse_inventories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
