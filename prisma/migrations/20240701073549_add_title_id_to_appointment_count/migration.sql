/*
  Warnings:

  - Added the required column `branch_id` to the `schedule_service_appointment_count_by_titles` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "schedule_service_appointment_count_by_titles" ADD COLUMN     "branch_id" INTEGER NOT NULL;
