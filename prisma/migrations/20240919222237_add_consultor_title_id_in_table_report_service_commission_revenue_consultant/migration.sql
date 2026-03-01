/*
  Warnings:

  - Added the required column `consultor_title_id` to the `report_service_commission_revenue_consultants` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "report_service_commission_revenue_consultants" ADD COLUMN     "consultor_title_id" INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE "report_service_commission_revenue_consultants" ADD CONSTRAINT "report_service_commission_revenue_consultants_consultor_ti_fkey" FOREIGN KEY ("consultor_title_id") REFERENCES "report_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
