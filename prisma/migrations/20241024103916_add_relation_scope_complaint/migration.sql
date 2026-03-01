-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_scope_id_fkey" FOREIGN KEY ("scope_id") REFERENCES "complaint_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
