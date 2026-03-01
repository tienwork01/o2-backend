-- AlterTable
ALTER TABLE "clinic_service_prescriptions" ADD COLUMN     "customer_group_id" INTEGER;

-- AddForeignKey
ALTER TABLE "clinic_service_prescriptions" ADD CONSTRAINT "clinic_service_prescriptions_customer_group_id_fkey" FOREIGN KEY ("customer_group_id") REFERENCES "clinic_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
