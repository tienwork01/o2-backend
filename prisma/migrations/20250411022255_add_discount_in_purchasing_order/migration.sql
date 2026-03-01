
-- AlterTable
ALTER TABLE "purchasing_service_order_items" ADD COLUMN     "discount_amount" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "discount_rate" DOUBLE PRECISION DEFAULT 0;
