/*
  Warnings:

  - You are about to drop the `product_service_product_items` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "product_service_product_items" DROP CONSTRAINT "product_service_product_items_product_id_fkey";

-- DropForeignKey
ALTER TABLE "product_service_product_items" DROP CONSTRAINT "product_service_product_items_product_item_id_fkey";

-- DropTable
DROP TABLE "product_service_product_items";

-- CreateTable
CREATE TABLE "product_service_combos" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "combo_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_combos_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "product_service_combos" ADD CONSTRAINT "product_service_combos_combo_id_fkey" FOREIGN KEY ("combo_id") REFERENCES "product_service_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_combos" ADD CONSTRAINT "product_service_combos_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_service_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
