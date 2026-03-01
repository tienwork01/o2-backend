-- AlterTable
ALTER TABLE "order_service_orders" ADD COLUMN     "stock_zone_id" INTEGER;

-- CreateTable
CREATE TABLE "order_service_barcodes" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "item_id" INTEGER NOT NULL,
    "barcode_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "item_line_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_service_barcodes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "order_service_barcodes_platform_id_item_id_barcode_id_item__key" ON "order_service_barcodes"("platform_id", "item_id", "barcode_id", "item_line_id");

-- AddForeignKey
ALTER TABLE "order_service_orders" ADD CONSTRAINT "order_service_orders_stock_zone_id_fkey" FOREIGN KEY ("stock_zone_id") REFERENCES "order_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_service_barcodes" ADD CONSTRAINT "order_service_barcodes_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "order_service_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
