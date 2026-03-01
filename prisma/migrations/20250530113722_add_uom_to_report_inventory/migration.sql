-- AlterTable
ALTER TABLE "report_service_warehouse_inventories" ADD COLUMN     "uom_id" INTEGER,
ADD COLUMN     "uom_name" TEXT;

ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_INVENTORY_REPORT';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_INVENTORY_REPORT';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_INVENTORY_REPORT';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_DETAIL_INVENTORY_REPORT';

-- CreateTable
CREATE TABLE "report_service_warehouse_inventory_barcodes" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "inventory_id" INTEGER NOT NULL,
    "lot_number" TEXT NOT NULL,
    "exp_date" TIMESTAMP(3) NOT NULL,
    "barcode_id" INTEGER NOT NULL,
    "barcode" TEXT NOT NULL,
    "beginning_quantity" INTEGER NOT NULL DEFAULT 0,
    "ending_quantity" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_warehouse_inventory_barcodes_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "report_service_warehouse_inventory_barcodes" ADD CONSTRAINT "report_service_warehouse_inventory_barcodes_inventory_id_fkey" FOREIGN KEY ("inventory_id") REFERENCES "report_service_warehouse_inventories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
