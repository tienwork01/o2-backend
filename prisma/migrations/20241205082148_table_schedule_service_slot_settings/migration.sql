/*
  Warnings:

  - You are about to drop the column `promotionStatus` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - You are about to drop the column `promotionType` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - Added the required column `promotion_type` to the `promotion_service_promotions` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "WeekDay" AS ENUM ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_SLOT_SETTING';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_SLOT_SETTING';

-- CreateTable
CREATE TABLE "schedule_service_slot_settings" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "day" "WeekDay" NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "shift_id" INTEGER NOT NULL,
    "product_service_id" INTEGER NOT NULL,
    "max_slot" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schedule_service_slot_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "schedule_service_slot_settings_platform_id_branch_id_shift__key" ON "schedule_service_slot_settings"("platform_id", "branch_id", "shift_id", "product_service_id", "day");

-- AddForeignKey
ALTER TABLE "schedule_service_slot_settings" ADD CONSTRAINT "schedule_service_slot_settings_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "schedule_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_service_slot_settings" ADD CONSTRAINT "schedule_service_slot_settings_product_service_id_fkey" FOREIGN KEY ("product_service_id") REFERENCES "schedule_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_service_slot_settings" ADD CONSTRAINT "schedule_service_slot_settings_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "schedule_service_shifts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
