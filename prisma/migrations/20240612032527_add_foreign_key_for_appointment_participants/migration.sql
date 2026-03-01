-- AddForeignKey
ALTER TABLE "schedule_service_appointment_participants" ADD CONSTRAINT "schedule_service_appointment_participants_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "schedule_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
