/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "PrescriptionSendStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_INTEGRATED_PRESCRIPTIONS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_INTEGRATED_PRESCRIPTIONS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_INTEGRATED_PRESCRIPTION';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_INTEGRATED_PRESCRIPTIONS';
ALTER TYPE "PermissionNameType" ADD VALUE 'SEND_INTEGRATED_PRESCRIPTION';

-- CreateTable
CREATE TABLE "integration_service_categories" (
    "id" INTEGER NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "address" TEXT,
    "color" VARCHAR(100),
    "category_type" "CategoryType" NOT NULL,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_service_prescriptions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "reference_code" TEXT NOT NULL,
    "visit_id" INTEGER NOT NULL,
    "type" "MedicineType" NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT,
    "identification_number" TEXT,
    "health_id" TEXT,
    "health_insurance_number" TEXT,
    "birth" TIMESTAMP(3),
    "sex" TEXT,
    "weight" DOUBLE PRECISION,
    "diagnosis_code" TEXT,
    "diagnosis_name" TEXT,
    "conclusion" TEXT,
    "note" TEXT,
    "treatment_type" TEXT,
    "medication_course" TEXT,
    "advice" TEXT,
    "appointment_date" TIMESTAMP(3),
    "prescription_date" TIMESTAMP(3) NOT NULL,
    "digital_signature" TEXT,
    "guardian_name" TEXT,
    "guardian_phone" TEXT,
    "guardian_address" TEXT,
    "doctor_id" INTEGER NOT NULL,
    "doctor_name" TEXT NOT NULL,
    "sender_id" INTEGER,
    "sender_name" TEXT,
    "send_status" "PrescriptionSendStatus" NOT NULL DEFAULT 'PENDING',
    "send_date" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_service_prescriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_service_prescription_items" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "prescription_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "product_name" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "uom_id" INTEGER NOT NULL,
    "usage_instructions" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_service_prescription_items_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "integration_service_prescriptions" ADD CONSTRAINT "integration_service_prescriptions_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "integration_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_service_prescription_items" ADD CONSTRAINT "integration_service_prescription_items_prescription_id_fkey" FOREIGN KEY ("prescription_id") REFERENCES "integration_service_prescriptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_service_prescription_items" ADD CONSTRAINT "integration_service_prescription_items_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "integration_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;