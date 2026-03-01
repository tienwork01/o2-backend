/*
  Warnings:

  - You are about to drop the column `creator_id` on the `promotion_service_customer_id_conditions` table. All the data in the column will be lost.
  - You are about to drop the column `creator_name` on the `promotion_service_customer_id_conditions` table. All the data in the column will be lost.
  - You are about to drop the column `promotionStatus` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - You are about to drop the column `promotionType` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - You are about to alter the column `discount_rate` on the `promotion_service_vouchers` table. The data in that column could be lost. The data in that column will be cast from `Decimal(5,2)` to `Decimal(3,2)`.

*/
-- AlterTable
-- ALTER TABLE "promotion_service_promotions" DROP COLUMN "promotionStatus",
-- DROP COLUMN "promotionType",
-- ADD COLUMN     "promotion_status" "PromotionStatus" NOT NULL DEFAULT 'PENDING',
-- ADD COLUMN     "promotion_type" "PromotionType" NOT NULL DEFAULT 'ORDER';
