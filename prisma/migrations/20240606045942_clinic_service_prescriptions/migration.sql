-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_FORM_RESPONSES';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_FORM_RESPONSE';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_FORM_RESPONSE';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_FORM_RESPONSE';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_PRESCRIPTIONS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_PRESCRIPTION';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_PRESCRIPTION';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_PRESCRIPTION';

-- CreateTable
CREATE TABLE "clinic_service_prescriptions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "visit_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "warehouse_id" INTEGER NOT NULL,
    "total_estimated_price" BIGINT NOT NULL,
    "created_by_id" INTEGER NOT NULL,
    "created_by_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_prescriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClinicServicePrescriptionItem" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "prescription_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "product_name" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "uom_name" TEXT NOT NULL,
    "selling_price" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "actual_purchase_quantity" BIGINT NOT NULL DEFAULT 0,
    "morning_dosage" TEXT,
    "noon_dosage" TEXT,
    "afternoon_dosage" TEXT,
    "evening_dosage" TEXT,
    "usage_instructions" TEXT,
    "doctor_notes" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClinicServicePrescriptionItem_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "clinic_service_prescriptions" ADD CONSTRAINT "clinic_service_prescriptions_visit_id_fkey" FOREIGN KEY ("visit_id") REFERENCES "clinic_service_visits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_prescriptions" ADD CONSTRAINT "clinic_service_prescriptions_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "clinic_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClinicServicePrescriptionItem" ADD CONSTRAINT "ClinicServicePrescriptionItem_prescription_id_fkey" FOREIGN KEY ("prescription_id") REFERENCES "clinic_service_prescriptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
