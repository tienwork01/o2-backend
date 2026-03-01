-- CreateEnum
CREATE TYPE "WarehouseTransferStatus" AS ENUM ('NEW', 'EXPORTING', 'WAIT_FOR_IMPORT', 'IMPORTING', 'DONE', 'CANCELED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_WAREHOUSE_TRANSFERS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_WAREHOUSE_TRANSFER';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_WAREHOUSE_TRANSFER';
ALTER TYPE "PermissionNameType" ADD VALUE 'CANCEL_WAREHOUSE_TRANSFER';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_WAREHOUSE_TRANSFERS';

-- CreateTable
CREATE TABLE "warehouse_service_warehouse_transfers" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "code" VARCHAR(32) NOT NULL,
    "export_warehouse_id" INTEGER NOT NULL,
    "import_warehouse_id" INTEGER NOT NULL,
    "status" "WarehouseTransferStatus" NOT NULL DEFAULT 'NEW',
    "note" VARCHAR(255),
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "warehouse_service_warehouse_transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "warehouse_service_warehouse_transfer_items" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "request_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "sku" TEXT NOT NULL,
    "product_name" TEXT NOT NULL,
    "uom_id" INTEGER NOT NULL,
    "uom_name" TEXT NOT NULL,
    "item_line_id" INTEGER NOT NULL,
    "requested_quantity" INTEGER NOT NULL,
    "exported_quantity" INTEGER NOT NULL DEFAULT 0,
    "imported_quantity" INTEGER NOT NULL DEFAULT 0,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warehouse_service_warehouse_transfer_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "warehouse_service_warehouse_transfers_platform_id_code_key" ON "warehouse_service_warehouse_transfers"("platform_id", "code");

-- AddForeignKey
ALTER TABLE "warehouse_service_warehouse_transfers" ADD CONSTRAINT "warehouse_service_warehouse_transfers_export_warehouse_id_fkey" FOREIGN KEY ("export_warehouse_id") REFERENCES "warehouse_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_warehouse_transfers" ADD CONSTRAINT "warehouse_service_warehouse_transfers_import_warehouse_id_fkey" FOREIGN KEY ("import_warehouse_id") REFERENCES "warehouse_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_warehouse_transfer_items" ADD CONSTRAINT "warehouse_service_warehouse_transfer_items_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "warehouse_service_warehouse_transfers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_warehouse_transfer_items" ADD CONSTRAINT "warehouse_service_warehouse_transfer_items_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "warehouse_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
