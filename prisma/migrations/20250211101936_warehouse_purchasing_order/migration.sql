/*
  Warnings:

  - The values [DRAFF] on the enum `PurchasingOrderStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `price_after_vat` on the `purchasing_service_order_items` table. All the data in the column will be lost.
  - You are about to drop the column `uom_name` on the `purchasing_service_order_items` table. All the data in the column will be lost.
  - You are about to drop the column `total_amount_vat` on the `purchasing_service_orders` table. All the data in the column will be lost.
  - You are about to drop the column `total_discount` on the `purchasing_service_orders` table. All the data in the column will be lost.
  - You are about to drop the column `total_payment` on the `purchasing_service_orders` table. All the data in the column will be lost.
  - You are about to drop the column `warehouse_name` on the `purchasing_service_orders` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "PurchasingOrderStatus_new" AS ENUM ('DRAFT', 'PARTIAL_IMPORTED', 'IMPORTED', 'SENT', 'CANCELED');
ALTER TABLE "purchasing_service_orders" ALTER COLUMN "status" TYPE "PurchasingOrderStatus_new" USING ("status"::text::"PurchasingOrderStatus_new");
ALTER TYPE "PurchasingOrderStatus" RENAME TO "PurchasingOrderStatus_old";
ALTER TYPE "PurchasingOrderStatus_new" RENAME TO "PurchasingOrderStatus";
DROP TYPE "PurchasingOrderStatus_old";
COMMIT;

-- AlterTable
ALTER TABLE "purchasing_service_order_items" DROP COLUMN "price_after_vat",
DROP COLUMN "uom_name",
ADD COLUMN     "item_line_id" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "purchasing_service_orders" DROP COLUMN "total_amount_vat",
DROP COLUMN "total_discount",
DROP COLUMN "total_payment",
DROP COLUMN "warehouse_name";

-- AddForeignKey
ALTER TABLE "purchasing_service_orders" ADD CONSTRAINT "purchasing_service_orders_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "purchasing_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchasing_service_order_items" ADD CONSTRAINT "purchasing_service_order_items_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "purchasing_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
