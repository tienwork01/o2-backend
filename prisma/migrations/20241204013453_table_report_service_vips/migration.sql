/*
  Warnings:

  - You are about to drop the column `promotionStatus` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - You are about to drop the column `promotionType` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - Added the required column `promotion_type` to the `promotion_service_promotions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
ALTER TYPE "PermissionNameType" ADD VALUE 'VIEW_VIP_REPORT';

-- AlterTable
-- ALTER TABLE "promotion_service_promotions" DROP COLUMN "promotionStatus",
-- DROP COLUMN "promotionType",
-- ADD COLUMN     "promotion_status" "PromotionStatus" NOT NULL DEFAULT 'PENDING',
-- ADD COLUMN     "promotion_type" "PromotionType" NOT NULL;

-- CreateTable
CREATE TABLE "report_service_vips" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "vip_type_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "branch_name" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_vips_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "report_service_vips_date_platform_id_idx" ON "report_service_vips"("date", "platform_id");

-- AddForeignKey
ALTER TABLE "report_service_vips" ADD CONSTRAINT "report_service_vips_vip_type_id_fkey" FOREIGN KEY ("vip_type_id") REFERENCES "report_service_vip_service_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
