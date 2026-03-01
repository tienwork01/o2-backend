/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateTable
CREATE TABLE "integration_service_prescription_error_logs" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "prescription_id" INTEGER NOT NULL,
    "error_message" TEXT[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_service_prescription_error_logs_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "integration_service_prescription_error_logs" ADD CONSTRAINT "integration_service_prescription_error_logs_prescription_i_fkey" FOREIGN KEY ("prescription_id") REFERENCES "integration_service_prescriptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;