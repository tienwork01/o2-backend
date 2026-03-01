/*
  Warnings:

  - You are about to drop the column `creator_id` on the `promotion_service_customer_id_conditions` table. All the data in the column will be lost.
  - You are about to drop the column `creator_name` on the `promotion_service_customer_id_conditions` table. All the data in the column will be lost.
  - You are about to alter the column `discount_rate` on the `promotion_service_vouchers` table. The data in that column could be lost. The data in that column will be cast from `Decimal(5,2)` to `Decimal(3,2)`.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_ORDER_WITH_PROMOTION';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_ORDER_EXPORT_WITH_PROMOTION';

-- AlterTable
-- ALTER TABLE "promotion_service_customer_id_conditions" DROP COLUMN "creator_id",
-- DROP COLUMN "creator_name";

-- AlterTable
ALTER TABLE "promotion_service_vouchers" ALTER COLUMN "discount_rate" SET DATA TYPE DECIMAL(3,2);
