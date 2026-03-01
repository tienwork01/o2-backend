/*
  Warnings:

  - A unique constraint covering the columns `[code]` on the table `report_service_vip_service_types` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'REPORT_CREATE_VIP_CONSULTATION';
ALTER TYPE "PermissionNameType" ADD VALUE 'REPORT_GET_VIP_CONSULTATION';
ALTER TYPE "PermissionNameType" ADD VALUE 'REPORT_UPDATE_VIP_CONSULTATION';
ALTER TYPE "PermissionNameType" ADD VALUE 'REPORT_DELETE_VIP_CONSULTATION';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_VIP_TYPE';

-- CreateTable
CREATE TABLE "report_service_vip_consultations" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "service_type_code" TEXT NOT NULL,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "creator_title_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_vip_consultations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_vip_service_units" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "min_price_after_discount" INTEGER NOT NULL,
    "max_price_after_discount" INTEGER NOT NULL,
    "unit" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_vip_service_units_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "report_service_vip_service_units_platform_id_min_price_afte_key" ON "report_service_vip_service_units"("platform_id", "min_price_after_discount", "max_price_after_discount");

-- CreateIndex
CREATE UNIQUE INDEX "report_service_vip_service_types_code_key" ON "report_service_vip_service_types"("code");

-- AddForeignKey
ALTER TABLE "report_service_vip_consultations" ADD CONSTRAINT "report_service_vip_consultations_service_type_code_fkey" FOREIGN KEY ("service_type_code") REFERENCES "report_service_vip_service_types"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_service_vip_consultations" ADD CONSTRAINT "report_service_vip_consultations_creator_title_id_fkey" FOREIGN KEY ("creator_title_id") REFERENCES "report_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
