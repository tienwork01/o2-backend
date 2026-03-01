/*
  Warnings:

  - You are about to drop the column `date` on the `schedule_service_appointment_count_by_titles` table. All the data in the column will be lost.
  - Added the required column `shift_id` to the `schedule_service_appointment_count_by_titles` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "schedule_service_appointment_count_by_titles_platform_id_ti_key";

-- AlterTable
ALTER TABLE "schedule_service_appointment_count_by_titles" DROP COLUMN "date",
ADD COLUMN     "shift_id" SMALLINT NOT NULL;
