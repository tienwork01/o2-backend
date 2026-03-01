/*
  Warnings:

  - You are about to drop the column `promotionStatus` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - You are about to drop the column `promotionType` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - You are about to drop the column `day` on the `schedule_service_slot_settings` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[platform_id,branch_id,shift_id,product_service_id,day_from_sunday]` on the table `schedule_service_slot_settings` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `promotion_type` to the `promotion_service_promotions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `day_from_sunday` to the `schedule_service_slot_settings` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "schedule_service_slot_settings_platform_id_branch_id_shift__key";

-- AlterTable
ALTER TABLE "schedule_service_slot_settings" DROP COLUMN "day",
ADD COLUMN     "day_from_sunday" INTEGER NOT NULL;

-- DropEnum
DROP TYPE "WeekDay";

-- CreateIndex
CREATE UNIQUE INDEX "schedule_service_slot_settings_platform_id_branch_id_shift__key" ON "schedule_service_slot_settings"("platform_id", "branch_id", "shift_id", "product_service_id", "day_from_sunday");
