/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[visit_id]` on the table `report_service_medical_examination_books` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.

-- AlterTable
ALTER TABLE "report_service_medical_examination_books" ADD COLUMN     "visit_id" INTEGER;


-- CreateTable
CREATE TABLE "report_service_diagnosis_and_symptom_logs" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "visit_id" INTEGER NOT NULL,
    "diagnosis" TEXT[],
    "symptom" TEXT[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_diagnosis_and_symptom_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "report_service_medical_examination_books_visit_id_key" ON "report_service_medical_examination_books"("visit_id");
