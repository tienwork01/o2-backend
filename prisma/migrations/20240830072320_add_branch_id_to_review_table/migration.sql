/*
  Warnings:

  - You are about to drop the column `queue_id` on the `clinic_service_reviews` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "clinic_service_reviews" DROP CONSTRAINT "clinic_service_reviews_queue_id_fkey";

-- AlterTable
ALTER TABLE "clinic_service_reviews" DROP COLUMN "queue_id",
ADD COLUMN     "branch_id" INTEGER;

-- AddForeignKey
ALTER TABLE "clinic_service_reviews" ADD CONSTRAINT "clinic_service_reviews_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "clinic_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_reviews" ADD CONSTRAINT "clinic_service_reviews_product_service_id_fkey" FOREIGN KEY ("product_service_id") REFERENCES "clinic_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
