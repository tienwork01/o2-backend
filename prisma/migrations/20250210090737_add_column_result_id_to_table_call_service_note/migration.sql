/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "call_service_notes" ADD COLUMN     "result_id" INTEGER;

-- AddForeignKey
ALTER TABLE "call_service_notes" ADD CONSTRAINT "call_service_notes_result_id_fkey" FOREIGN KEY ("result_id") REFERENCES "call_service_call_results"("id") ON DELETE SET NULL ON UPDATE CASCADE;
