-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_BARCODES';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_BARCODE_STOCKS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_BARCODE_STOCK';

-- AlterTable
ALTER TABLE "warehouse_service_barcodes" ALTER COLUMN "mfg_date" DROP NOT NULL;
