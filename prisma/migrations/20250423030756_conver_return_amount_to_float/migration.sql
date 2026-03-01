-- AlterTable
ALTER TABLE "purchasing_service_order_items" 
ALTER COLUMN "actual_amount" SET DEFAULT 0,
ALTER COLUMN "actual_amount" SET DATA TYPE DOUBLE PRECISION;
