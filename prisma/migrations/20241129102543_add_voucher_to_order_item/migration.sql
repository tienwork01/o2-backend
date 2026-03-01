-- AlterTable
ALTER TABLE "order_service_items" ADD COLUMN     "voucher_amount" DOUBLE PRECISION,
ADD COLUMN     "voucher_info" JSONB;
