/*
  Warnings:

  - The values [UNPAID] on the enum `OrderStatus` will be removed. If these variants are still used in the database, this will fail.
  - Changed the type of `product_id` on the `order_service_items` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterEnum
BEGIN;
UPDATE "order_service_orders"
SET "status" = 'NEW'
WHERE "status" = 'UNPAID';
CREATE TYPE "OrderStatus_new" AS ENUM ('NEW', 'PAID', 'CANCEL');
ALTER TABLE "order_service_orders" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "order_service_orders" ALTER COLUMN "status" TYPE "OrderStatus_new" USING ("status"::text::"OrderStatus_new");
ALTER TYPE "OrderStatus" RENAME TO "OrderStatus_old";
ALTER TYPE "OrderStatus_new" RENAME TO "OrderStatus";
DROP TYPE "OrderStatus_old";
ALTER TABLE "order_service_orders" ALTER COLUMN "status" SET DEFAULT 'NEW';
COMMIT;

-- AlterTable
BEGIN;
ALTER TABLE "order_service_items" ADD COLUMN "product_id_temp" INTEGER;
UPDATE "order_service_items" SET "product_id_temp" = NULLIF("product_id",'')::INTEGER;
ALTER TABLE "order_service_items" DROP COLUMN "product_id";
ALTER TABLE "order_service_items" RENAME COLUMN "product_id_temp" TO "product_id";
ALTER TABLE "order_service_items" ALTER COLUMN "product_id" SET NOT NULL;
COMMIT;

-- AlterTable
ALTER TABLE "order_service_payments" ALTER COLUMN "reference_code" DROP NOT NULL;
