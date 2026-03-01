/*
  Warnings:

  - The values [DISCOUNT_VOUCHER,GIFT] on the enum `PromotionType` will be removed. If these variants are still used in the database, this will fail.
  - You are about to alter the column `discount_rate` on the `promotion_service_vouchers` table. The data in that column could be lost. The data in that column will be cast from `Decimal(5,2)` to `Decimal(5,4)`.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "PromotionType_new" AS ENUM ('ORDER', 'PRODUCT_QUANTITY', 'VOUCHER_DISCOUNT', 'VOUCHER_GIFT', 'GIFT_BASED_ON_ORDER', 'GIFT_BASED_ON_ITEMS');
ALTER TABLE "promotion_service_promotions" ALTER COLUMN "promotionType" TYPE "PromotionType_new" USING ("promotionType"::text::"PromotionType_new");
ALTER TYPE "PromotionType" RENAME TO "PromotionType_old";
ALTER TYPE "PromotionType_new" RENAME TO "PromotionType";
DROP TYPE "PromotionType_old";
COMMIT;

-- AlterTable
ALTER TABLE "promotion_service_vouchers" ALTER COLUMN "discount_rate" SET DATA TYPE DECIMAL(5,4);
