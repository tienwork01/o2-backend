/*
  Warnings:

  - The values [GET_PROMOTION_ORDERS,EXPORT_TASK_LOGS] on the enum `PermissionNameType` will be removed. If these variants are still used in the database, this will fail.
  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "complaint_service_complaints" ADD COLUMN     "group_topic_id" INTEGER;

-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_group_topic_id_fkey" FOREIGN KEY ("group_topic_id") REFERENCES "complaint_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
