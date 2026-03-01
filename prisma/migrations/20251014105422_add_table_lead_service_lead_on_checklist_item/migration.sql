/*
  Warnings:

  - You are about to drop the column `created_at` on the `integration_service_electronic_invoice_error_logs` table. All the data in the column will be lost.
  - You are about to drop the column `is_active` on the `integration_service_electronic_invoice_error_logs` table. All the data in the column will be lost.
  - You are about to drop the column `updated_at` on the `integration_service_electronic_invoice_error_logs` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/

-- CreateTable
CREATE TABLE "lead_service_staff_managements" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "lead_id" INTEGER NOT NULL,
    "status_id" INTEGER NOT NULL,
    "staff_id" INTEGER NOT NULL,
    "staff_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_staff_managements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_service_lead_on_checklist_items" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "lead_id" INTEGER NOT NULL,
    "checklist_item_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_lead_on_checklist_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "lead_service_staff_managements_platform_id_staff_id_key" ON "lead_service_staff_managements"("platform_id", "staff_id");

-- AddForeignKey
ALTER TABLE "lead_service_checklist_items" ADD CONSTRAINT "lead_service_checklist_items_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "lead_service_statuses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_staff_managements" ADD CONSTRAINT "lead_service_staff_managements_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "lead_service_leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_staff_managements" ADD CONSTRAINT "lead_service_staff_managements_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "lead_service_statuses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_lead_on_checklist_items" ADD CONSTRAINT "lead_service_lead_on_checklist_items_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "lead_service_leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_lead_on_checklist_items" ADD CONSTRAINT "lead_service_lead_on_checklist_items_checklist_item_id_fkey" FOREIGN KEY ("checklist_item_id") REFERENCES "lead_service_checklist_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
