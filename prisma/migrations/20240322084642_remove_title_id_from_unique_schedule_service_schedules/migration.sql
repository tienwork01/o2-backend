/*
  Warnings:

  - A unique constraint covering the columns `[platform_id,branch_id,staff_id,date,shift_id]` on the table `schedule_service_schedules` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "schedule_service_schedules_platform_id_branch_id_title_id_s_key";

-- CreateIndex
CREATE UNIQUE INDEX "schedule_service_schedules_platform_id_branch_id_staff_id_d_key" ON "schedule_service_schedules"("platform_id", "branch_id", "staff_id", "date", "shift_id");
