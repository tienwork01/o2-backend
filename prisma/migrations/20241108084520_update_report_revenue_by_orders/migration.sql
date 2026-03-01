-- AlterTable
ALTER TABLE "report_service_revenue_by_orders" ADD COLUMN     "actual_received_amount" BIGINT,
ADD COLUMN     "cashier_name" TEXT,
ADD COLUMN     "doctor_name" TEXT,
ADD COLUMN     "order_created_at" TIMESTAMP(3),
ADD COLUMN     "product_group" TEXT[],
ADD COLUMN     "reference_code" TEXT;
