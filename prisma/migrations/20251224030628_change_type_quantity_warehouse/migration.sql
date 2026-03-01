-- AlterTable
ALTER TABLE "warehouse_service_barcode_stocks" ALTER COLUMN "quantity" SET DATA TYPE DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "warehouse_service_export_request_items" ALTER COLUMN "requested_quantity" SET DEFAULT 0,
ALTER COLUMN "requested_quantity" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "exported_quantity" SET DEFAULT 0,
ALTER COLUMN "exported_quantity" SET DATA TYPE DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "warehouse_service_export_transaction_items" ALTER COLUMN "quantity" SET DEFAULT 0,
ALTER COLUMN "quantity" SET DATA TYPE DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "warehouse_service_import_request_items" ALTER COLUMN "requested_quantity" SET DEFAULT 0,
ALTER COLUMN "requested_quantity" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "imported_quantity" SET DEFAULT 0,
ALTER COLUMN "imported_quantity" SET DATA TYPE DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "warehouse_service_import_transaction_items" ALTER COLUMN "quantity" SET DEFAULT 0,
ALTER COLUMN "quantity" SET DATA TYPE DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "warehouse_service_product_stocks" ALTER COLUMN "available_quantity" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "physical_quantity" SET DATA TYPE DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "warehouse_service_warehouse_transfer_items" ALTER COLUMN "requested_quantity" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "exported_quantity" SET DEFAULT 0,
ALTER COLUMN "exported_quantity" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "imported_quantity" SET DEFAULT 0,
ALTER COLUMN "imported_quantity" SET DATA TYPE DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "warehouse_service_zone_transfer_barcodes" ALTER COLUMN "quantity" SET DEFAULT 0,
ALTER COLUMN "quantity" SET DATA TYPE DOUBLE PRECISION;