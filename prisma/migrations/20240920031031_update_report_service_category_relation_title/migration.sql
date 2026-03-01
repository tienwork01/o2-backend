-- AddForeignKey
ALTER TABLE "report_service_commission_titles" ADD CONSTRAINT "report_service_commission_titles_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "report_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
