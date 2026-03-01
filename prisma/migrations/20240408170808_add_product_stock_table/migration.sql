-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.

ALTER TYPE "PermissionNameType" ADD VALUE 'GET_PRODUCT_STOCKS';

-- CreateTable
CREATE TABLE "warehouse_service_product_stocks" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "sku" TEXT NOT NULL,
    "product_name" TEXT NOT NULL,
    "uom_id" INTEGER NOT NULL,
    "uom_name" TEXT NOT NULL,
    "warehouse_id" INTEGER NOT NULL,
    "stock_zone_id" INTEGER NOT NULL,
    "available_quantity" INTEGER NOT NULL,
    "physical_quantity" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warehouse_service_product_stocks_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "warehouse_service_product_stocks" ADD CONSTRAINT "warehouse_service_product_stocks_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouse_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_product_stocks" ADD CONSTRAINT "warehouse_service_product_stocks_stock_zone_id_fkey" FOREIGN KEY ("stock_zone_id") REFERENCES "warehouse_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
