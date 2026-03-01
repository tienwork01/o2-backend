/*
  Warnings:

  - You are about to drop the column `created_at` on the `integration_service_electronic_invoice_error_logs` table. All the data in the column will be lost.
  - You are about to drop the column `is_active` on the `integration_service_electronic_invoice_error_logs` table. All the data in the column will be lost.
  - You are about to drop the column `updated_at` on the `integration_service_electronic_invoice_error_logs` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_LEAD_NOTES';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_LEAD_NOTE';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_LEAD_NOTE';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_LEAD_NOTE';

-- AlterTable
ALTER TABLE "lead_service_leads" ADD COLUMN     "point" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "lead_service_status_logs" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "lead_id" INTEGER NOT NULL,
    "from_status_id" INTEGER NOT NULL,
    "to_status_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_status_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_service_notes" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "creator_id" INTEGER NOT NULL,
    "creator_title_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "creator_phone" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "lead_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_service_lead_on_evaluation_metric_indicators" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "lead_id" INTEGER NOT NULL,
    "indicator_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_lead_on_evaluation_metric_indicators_pkey" PRIMARY KEY ("id")
);


-- AddForeignKey
ALTER TABLE "lead_service_status_logs" ADD CONSTRAINT "lead_service_status_logs_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "lead_service_leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_status_logs" ADD CONSTRAINT "lead_service_status_logs_from_status_id_fkey" FOREIGN KEY ("from_status_id") REFERENCES "lead_service_statuses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_status_logs" ADD CONSTRAINT "lead_service_status_logs_to_status_id_fkey" FOREIGN KEY ("to_status_id") REFERENCES "lead_service_statuses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_notes" ADD CONSTRAINT "lead_service_notes_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "lead_service_leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_notes" ADD CONSTRAINT "lead_service_notes_creator_title_id_fkey" FOREIGN KEY ("creator_title_id") REFERENCES "lead_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_lead_on_evaluation_metric_indicators" ADD CONSTRAINT "lead_service_lead_on_evaluation_metric_indicators_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "lead_service_leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_lead_on_evaluation_metric_indicators" ADD CONSTRAINT "lead_service_lead_on_evaluation_metric_indicators_indicato_fkey" FOREIGN KEY ("indicator_id") REFERENCES "lead_service_evaluation_metric_indicators"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateIndex
CREATE UNIQUE INDEX "lead_service_lead_on_evaluation_metric_indicators_platform_id_lead_id_indicator_id_key" ON "lead_service_lead_on_evaluation_metric_indicators"("platform_id", "lead_id", "indicator_id");
