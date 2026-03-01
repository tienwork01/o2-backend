/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateTable
CREATE TABLE "product_service_product_consumables" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_product_consumables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_service_product_consumable_items" (
    "id" SERIAL NOT NULL,
    "consumable_id" INTEGER NOT NULL,
    "product_consumable_id" INTEGER NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_product_consumable_items_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "product_service_product_consumables" ADD CONSTRAINT "product_service_product_consumables_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_service_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_product_consumable_items" ADD CONSTRAINT "product_service_product_consumable_items_consumable_id_fkey" FOREIGN KEY ("consumable_id") REFERENCES "product_service_product_consumables"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_product_consumable_items" ADD CONSTRAINT "product_service_product_consumable_items_product_consumabl_fkey" FOREIGN KEY ("product_consumable_id") REFERENCES "product_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
