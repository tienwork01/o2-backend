/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_LIST_VISITS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_VISIT';

-- AlterTable
ALTER TABLE "clinic_service_visits" ADD COLUMN     "cashier_staff_id" INTEGER,
ADD COLUMN     "cashier_staff_name" TEXT;

-- CreateTable
CREATE TABLE "clinic_service_clinical_progresses" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "visit_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_clinical_progresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_service_clinical_stages" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "visit_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_clinical_stages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_service_customer_staff_assignments" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "staff_id" INTEGER NOT NULL,
    "staff_name" TEXT NOT NULL,
    "staff_phone" TEXT NOT NULL,
    "staff_title_id" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinic_service_customer_staff_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "clinic_service_clinical_progresses_platform_id_visit_id_nam_key" ON "clinic_service_clinical_progresses"("platform_id", "visit_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "clinic_service_clinical_stages_platform_id_visit_id_name_key" ON "clinic_service_clinical_stages"("platform_id", "visit_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "clinic_service_customer_staff_assignments_platform_id_custo_key" ON "clinic_service_customer_staff_assignments"("platform_id", "customer_id", "staff_id");

-- AddForeignKey
ALTER TABLE "clinic_service_clinical_progresses" ADD CONSTRAINT "clinic_service_clinical_progresses_visit_id_fkey" FOREIGN KEY ("visit_id") REFERENCES "clinic_service_visits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_clinical_stages" ADD CONSTRAINT "clinic_service_clinical_stages_visit_id_fkey" FOREIGN KEY ("visit_id") REFERENCES "clinic_service_visits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
