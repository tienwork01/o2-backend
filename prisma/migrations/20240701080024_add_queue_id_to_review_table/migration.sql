/*
  Warnings:

  - Added the required column `queue_id` to the `clinic_service_reviews` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "clinic_service_reviews" ADD COLUMN     "queue_id" INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE "clinic_service_reviews" ADD CONSTRAINT "clinic_service_reviews_queue_id_fkey" FOREIGN KEY ("queue_id") REFERENCES "clinic_service_queues"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
