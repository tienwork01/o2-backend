-- AlterTable
ALTER TABLE "clinic_service_service_usages" ADD COLUMN     "created_by_title_id" INTEGER;

-- AddForeignKey
ALTER TABLE "clinic_service_service_usages" ADD CONSTRAINT "clinic_service_service_usages_created_by_title_id_fkey" FOREIGN KEY ("created_by_title_id") REFERENCES "clinic_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
