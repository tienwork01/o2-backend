/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "TreatmentDoseStatus" AS ENUM ('ACTIVE', 'PAUSED', 'COMPLETED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_TREATMENT_DOSES';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_TREATMENT_DOSE';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_TREATMENT_DOSE';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_TREATMENT_DOSE_LOGS';

-- CreateTable
CREATE TABLE "clinic_service_treatment_doses" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "product_active_ingredient_id" INTEGER NOT NULL,
    "weight" INTEGER NOT NULL,
    "dose_per_weight" INTEGER NOT NULL,
    "current_accumulated_dose" INTEGER NOT NULL DEFAULT 0,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3),
    "status" "TreatmentDoseStatus" NOT NULL DEFAULT 'ACTIVE',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_treatment_doses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_service_dose_logs" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "dose_id" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "creator_type" "CreatorType" NOT NULL,
    "creator_id" INTEGER,
    "creator_name" TEXT,
    "creator_title_id" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_dose_logs_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "clinic_service_treatment_doses" ADD CONSTRAINT "clinic_service_treatment_doses_product_active_ingredient_i_fkey" FOREIGN KEY ("product_active_ingredient_id") REFERENCES "clinic_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_dose_logs" ADD CONSTRAINT "clinic_service_dose_logs_creator_title_id_fkey" FOREIGN KEY ("creator_title_id") REFERENCES "clinic_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_dose_logs" ADD CONSTRAINT "clinic_service_dose_logs_dose_id_fkey" FOREIGN KEY ("dose_id") REFERENCES "clinic_service_treatment_doses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
