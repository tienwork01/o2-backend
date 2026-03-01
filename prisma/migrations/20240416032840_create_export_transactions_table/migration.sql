-- CreateEnum
CREATE TYPE "ExportTransactionStatus" AS ENUM ('CANCELED', 'DONE');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_EXPORT_TRANSACTIONS';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_EXPORT_TRANSACTIONS';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_EXPORT_TRANSACTION';
ALTER TYPE "PermissionNameType" ADD VALUE 'CANCEL_EXPORT_TRANSACTION';

-- CreateTable
CREATE TABLE "warehouse_service_barcodes" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "product_name" TEXT NOT NULL,
    "sku" TEXT,
    "uom_id" INTEGER NOT NULL,
    "uom_name" TEXT NOT NULL,
    "lot_number" TEXT NOT NULL,
    "mfg_date" TIMESTAMP(3) NOT NULL,
    "exp_date" TIMESTAMP(3) NOT NULL,
    "barcode" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warehouse_service_barcodes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "warehouse_service_barcodes_on_stocks_on_warehouses" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "barcode_id" INTEGER NOT NULL,
    "stock_id" INTEGER NOT NULL,
    "warehouse_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warehouse_service_barcodes_on_stocks_on_warehouses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "warehouse_service_export_transactions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "request_id" INTEGER NOT NULL,
    "stock_zone_id" INTEGER NOT NULL,
    "note" TEXT,
    "status" "ExportTransactionStatus" NOT NULL DEFAULT 'DONE',
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warehouse_service_export_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "warehouse_service_export_transaction_items" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "transaction_id" INTEGER NOT NULL,
    "item_line_id" INTEGER NOT NULL DEFAULT 0,
    "barcode_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warehouse_service_export_transaction_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "warehouse_service_barcodes_platform_id_barcode_key" ON "warehouse_service_barcodes"("platform_id", "barcode");

-- CreateIndex
CREATE UNIQUE INDEX "warehouse_service_barcodes_on_stocks_on_warehouses_platform_key" ON "warehouse_service_barcodes_on_stocks_on_warehouses"("platform_id", "barcode_id", "stock_id", "warehouse_id");

-- CreateIndex
CREATE UNIQUE INDEX "warehouse_service_export_transactions_platform_id_code_key" ON "warehouse_service_export_transactions"("platform_id", "code");

-- AddForeignKey
ALTER TABLE "warehouse_service_barcodes_on_stocks_on_warehouses" ADD CONSTRAINT "warehouse_service_barcodes_on_stocks_on_warehouses_barcode_fkey" FOREIGN KEY ("barcode_id") REFERENCES "warehouse_service_barcodes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_barcodes_on_stocks_on_warehouses" ADD CONSTRAINT "warehouse_service_barcodes_on_stocks_on_warehouses_stock_i_fkey" FOREIGN KEY ("stock_id") REFERENCES "warehouse_service_product_stocks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_barcodes_on_stocks_on_warehouses" ADD CONSTRAINT "warehouse_service_barcodes_on_stocks_on_warehouses_warehou_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouse_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_export_transactions" ADD CONSTRAINT "warehouse_service_export_transactions_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "warehouse_service_export_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_export_transactions" ADD CONSTRAINT "warehouse_service_export_transactions_stock_zone_id_fkey" FOREIGN KEY ("stock_zone_id") REFERENCES "warehouse_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_export_transaction_items" ADD CONSTRAINT "warehouse_service_export_transaction_items_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "warehouse_service_export_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_export_transaction_items" ADD CONSTRAINT "warehouse_service_export_transaction_items_barcode_id_fkey" FOREIGN KEY ("barcode_id") REFERENCES "warehouse_service_barcodes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
