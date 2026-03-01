/*
  Warnings:

  - You are about to drop the column `promotionStatus` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - You are about to drop the column `promotionType` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - Added the required column `promotion_type` to the `promotion_service_promotions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "promotion_service_promotions" DROP COLUMN "promotionStatus",
DROP COLUMN "promotionType",
ADD COLUMN     "promotion_status" "PromotionStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "promotion_type" "PromotionType" NOT NULL;
