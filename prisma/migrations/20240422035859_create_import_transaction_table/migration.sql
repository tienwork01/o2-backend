-- CreateEnum
CREATE TYPE "ImportTransactionStatus" AS ENUM ('CANCELED', 'DONE');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_IMPORT_TRANSACTIONS';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_IMPORT_TRANSACTIONS';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_IMPORT_TRANSACTION';
ALTER TYPE "PermissionNameType" ADD VALUE 'CANCEL_IMPORT_TRANSACTION';

-- CreateTable
CREATE TABLE "warehouse_service_import_transactions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "request_id" INTEGER NOT NULL,
    "stock_zone_id" INTEGER NOT NULL,
    "status" "ImportTransactionStatus" NOT NULL DEFAULT 'DONE',
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warehouse_service_import_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "warehouse_service_import_transaction_items" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "transaction_id" INTEGER NOT NULL,
    "barcode_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "item_line_id" INTEGER NOT NULL DEFAULT 0,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warehouse_service_import_transaction_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "warehouse_service_import_transactions_platform_id_code_key" ON "warehouse_service_import_transactions"("platform_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "warehouse_service_import_transaction_items_platform_id_tran_key" ON "warehouse_service_import_transaction_items"("platform_id", "transaction_id", "barcode_id", "item_line_id");

-- AddForeignKey
ALTER TABLE "warehouse_service_import_transactions" ADD CONSTRAINT "warehouse_service_import_transactions_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "warehouse_service_import_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_import_transaction_items" ADD CONSTRAINT "warehouse_service_import_transaction_items_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "warehouse_service_import_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_import_transaction_items" ADD CONSTRAINT "warehouse_service_import_transaction_items_barcode_id_fkey" FOREIGN KEY ("barcode_id") REFERENCES "warehouse_service_barcodes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
