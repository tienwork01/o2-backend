/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "complaint_service_complaints" ADD COLUMN     "processed_at" TIMESTAMP(3),
ADD COLUMN     "processor_id" INTEGER,
ADD COLUMN     "processor_name" TEXT,
ADD COLUMN     "processor_title_id" INTEGER;

-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_processor_title_id_fkey" FOREIGN KEY ("processor_title_id") REFERENCES "complaint_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
