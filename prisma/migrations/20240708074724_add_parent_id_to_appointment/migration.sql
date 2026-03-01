-- AlterTable
ALTER TABLE "schedule_service_appointments" ADD COLUMN     "parent_id" INTEGER;

-- AddForeignKey
ALTER TABLE "schedule_service_appointments" ADD CONSTRAINT "schedule_service_appointments_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "schedule_service_appointments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
