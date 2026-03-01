/*
  Warnings:

  - The values [DISCOUNT_VOUCHER,GIFT] on the enum `PromotionType` will be removed. If these variants are still used in the database, this will fail.
  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "PromotionType_new" AS ENUM ('ORDER', 'PRODUCT_QUANTITY', 'VOUCHER_DISCOUNT', 'VOUCHER_GIFT', 'GIFT_BASED_ON_ORDER', 'GIFT_BASED_ON_ITEMS', 'PURCHASE_QUANTITY');
ALTER TABLE "promotion_service_promotions" ALTER COLUMN "promotion_type" DROP DEFAULT;
ALTER TABLE "promotion_service_promotions" ALTER COLUMN "promotion_type" TYPE "PromotionType_new" USING ("promotion_type"::text::"PromotionType_new");
ALTER TYPE "PromotionType" RENAME TO "PromotionType_old";
ALTER TYPE "PromotionType_new" RENAME TO "PromotionType";
DROP TYPE "PromotionType_old";
ALTER TABLE "promotion_service_promotions" ALTER COLUMN "promotion_type" SET DEFAULT 'ORDER';
COMMIT;

-- AlterTable
ALTER TABLE "promotion_service_promotions" ADD COLUMN     "applied_with_other_types" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "promotion_service_product_category_conditions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "promotion_id" INTEGER NOT NULL,
    "product_category_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promotion_service_product_category_conditions_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "promotion_service_product_category_conditions" ADD CONSTRAINT "promotion_service_product_category_conditions_promotion_id_fkey" FOREIGN KEY ("promotion_id") REFERENCES "promotion_service_promotions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
