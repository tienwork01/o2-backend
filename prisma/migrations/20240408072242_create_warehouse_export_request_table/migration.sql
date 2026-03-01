-- CreateEnum
CREATE TYPE "ExportRequestStatus" AS ENUM ('NEW', 'PARTIAL_OPEN', 'PARTIAL_CLOSED', 'DONE', 'CANCELED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CategoryType" ADD VALUE 'import_type';
ALTER TYPE "CategoryType" ADD VALUE 'export_type';
ALTER TYPE "CategoryType" ADD VALUE 'stock_zone';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_EXPORT_REQUESTS';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_EXPORT_REQUESTS';

-- CreateTable
CREATE TABLE "warehouse_service_categories" (
    "id" INTEGER NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "address" TEXT,
    "color" VARCHAR(20),
    "category_type" "CategoryType" NOT NULL,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warehouse_service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "warehouse_service_export_requests" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "reference_code" TEXT,
    "warehouse_id" INTEGER NOT NULL,
    "type_id" INTEGER NOT NULL,
    "note" TEXT,
    "status" "ExportRequestStatus" NOT NULL DEFAULT 'NEW',
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warehouse_service_export_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "warehouse_service_export_request_items" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "request_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "sku" TEXT NOT NULL,
    "product_name" TEXT NOT NULL,
    "uom_id" INTEGER NOT NULL,
    "uom_name" TEXT NOT NULL,
    "line_item_id" INTEGER NOT NULL,
    "requested_quantity" INTEGER NOT NULL,
    "exported_quantity" INTEGER NOT NULL,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warehouse_service_export_request_items_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "warehouse_service_export_requests" ADD CONSTRAINT "warehouse_service_export_requests_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouse_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_export_requests" ADD CONSTRAINT "warehouse_service_export_requests_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "warehouse_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_export_request_items" ADD CONSTRAINT "warehouse_service_export_request_items_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "warehouse_service_export_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_export_request_items" ADD CONSTRAINT "warehouse_service_export_request_items_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "warehouse_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
