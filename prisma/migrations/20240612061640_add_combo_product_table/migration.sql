-- CreateTable
CREATE TABLE "product_service_product_items" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "product_item_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_product_items_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "product_service_product_items" ADD CONSTRAINT "product_service_product_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_service_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_product_items" ADD CONSTRAINT "product_service_product_items_product_item_id_fkey" FOREIGN KEY ("product_item_id") REFERENCES "product_service_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
