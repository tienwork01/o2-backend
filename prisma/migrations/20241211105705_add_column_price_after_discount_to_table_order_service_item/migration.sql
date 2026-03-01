-- AlterEnum
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_PROMOTION_ORDERS';

-- AlterTable
ALTER TABLE "order_service_items" ADD COLUMN     "price_after_discount" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "promotion_service_promotions" ALTER COLUMN "promotion_type" SET DEFAULT 'ORDER';
