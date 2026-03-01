/*
  Warnings:

  - You are about to drop the `ClinicServicePrescriptionItem` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "ClinicServicePrescriptionItem" DROP CONSTRAINT "ClinicServicePrescriptionItem_prescription_id_fkey";

-- DropTable
DROP TABLE "ClinicServicePrescriptionItem";

-- CreateTable
CREATE TABLE "clinic_service_prescription_items" (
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

    CONSTRAINT "clinic_service_prescription_items_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "clinic_service_prescription_items" ADD CONSTRAINT "clinic_service_prescription_items_prescription_id_fkey" FOREIGN KEY ("prescription_id") REFERENCES "clinic_service_prescriptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
