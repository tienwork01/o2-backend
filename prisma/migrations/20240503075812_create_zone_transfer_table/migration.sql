-- CreateEnum
CREATE TYPE "ZoneTransferStatus" AS ENUM ('DONE');

-- CreateTable
CREATE TABLE "warehouse_service_zone_transfers" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "code" VARCHAR(32) NOT NULL,
    "warehouse_id" INTEGER NOT NULL,
    "exported_zone_id" INTEGER NOT NULL,
    "imported_zone_id" INTEGER NOT NULL,
    "status" "ZoneTransferStatus" NOT NULL DEFAULT 'DONE',
    "note" VARCHAR(256) NOT NULL,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warehouse_service_zone_transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "warehouse_service_zone_transfer_items" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "request_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "sku" TEXT NOT NULL,
    "product_name" TEXT NOT NULL,
    "uom_id" INTEGER NOT NULL,
    "uom_name" TEXT NOT NULL,
    "item_line_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warehouse_service_zone_transfer_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "warehouse_service_zone_transfer_barcodes" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "item_id" INTEGER NOT NULL,
    "barcode_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "item_line_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warehouse_service_zone_transfer_barcodes_pkey" PRIMARY KEY ("id")
);
