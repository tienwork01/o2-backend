-- AlterTable
ALTER TABLE "promotion_service_customer_id_conditions" ADD COLUMN     "creator_id" INTEGER,
ADD COLUMN     "creator_name" TEXT;

-- AlterTable
ALTER TABLE "promotion_service_vouchers" ALTER COLUMN "discount_rate" SET DATA TYPE DECIMAL(5,2);
