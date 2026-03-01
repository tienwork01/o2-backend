/*
  Warnings:

  - You are about to drop the `warehouse_service_barcodes_on_stocks_on_warehouses` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "warehouse_service_barcodes_on_stocks_on_warehouses" DROP CONSTRAINT "warehouse_service_barcodes_on_stocks_on_warehouses_barcode_fkey";

-- DropForeignKey
ALTER TABLE "warehouse_service_barcodes_on_stocks_on_warehouses" DROP CONSTRAINT "warehouse_service_barcodes_on_stocks_on_warehouses_stock_i_fkey";

-- DropForeignKey
ALTER TABLE "warehouse_service_barcodes_on_stocks_on_warehouses" DROP CONSTRAINT "warehouse_service_barcodes_on_stocks_on_warehouses_warehou_fkey";

-- DropTable
DROP TABLE "warehouse_service_barcodes_on_stocks_on_warehouses";

-- CreateTable
CREATE TABLE "warehouse_service_barcode_stocks" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "barcode_id" INTEGER NOT NULL,
    "warehouse_id" INTEGER NOT NULL,
    "stock_zone_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warehouse_service_barcode_stocks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "warehouse_service_barcode_stocks_platform_id_barcode_id_sto_key" ON "warehouse_service_barcode_stocks"("platform_id", "barcode_id", "stock_zone_id", "warehouse_id");

-- AddForeignKey
ALTER TABLE "warehouse_service_barcode_stocks" ADD CONSTRAINT "warehouse_service_barcode_stocks_barcode_id_fkey" FOREIGN KEY ("barcode_id") REFERENCES "warehouse_service_barcodes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_barcode_stocks" ADD CONSTRAINT "warehouse_service_barcode_stocks_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouse_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_service_barcode_stocks" ADD CONSTRAINT "warehouse_service_barcode_stocks_stock_zone_id_fkey" FOREIGN KEY ("stock_zone_id") REFERENCES "warehouse_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
