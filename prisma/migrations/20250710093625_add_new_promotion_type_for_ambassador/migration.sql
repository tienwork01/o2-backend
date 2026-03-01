/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "PromotionType" ADD VALUE 'AMBASSADOR';

-- AlterTable
ALTER TABLE "order_service_orders" ADD COLUMN     "voucher_amount" BIGINT DEFAULT 0;

-- AlterTable
ALTER TABLE "order_service_promotions" ADD COLUMN     "amount" INTEGER,
ADD COLUMN     "promotion_type" "PromotionType",
ADD COLUMN     "voucher_id" INTEGER;

-- AlterTable
ALTER TABLE "promotion_service_vouchers" ADD COLUMN     "customer_id" INTEGER,
ADD COLUMN     "customer_name" TEXT,
ADD COLUMN     "customer_phone" TEXT,
ADD COLUMN     "expired_at" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "promotion_service_ambassador_voucher_usages" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "voucher_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promotion_service_ambassador_voucher_usages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotion_service_product_group_conditions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "promotion_id" INTEGER NOT NULL,
    "group" "ProductGroup" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promotion_service_product_group_conditions_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "promotion_service_ambassador_voucher_usages" ADD CONSTRAINT "promotion_service_ambassador_voucher_usages_voucher_id_fkey" FOREIGN KEY ("voucher_id") REFERENCES "promotion_service_vouchers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_service_product_group_conditions" ADD CONSTRAINT "promotion_service_product_group_conditions_promotion_id_fkey" FOREIGN KEY ("promotion_id") REFERENCES "promotion_service_promotions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
