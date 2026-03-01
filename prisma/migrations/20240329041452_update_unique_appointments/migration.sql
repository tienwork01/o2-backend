/*
  Warnings:

  - A unique constraint covering the columns `[platform_id,customer_id,date,shift_id]` on the table `schedule_service_appointments` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "schedule_service_appointments_platform_id_customer_id_branc_key";

-- CreateIndex
CREATE UNIQUE INDEX "schedule_service_appointments_platform_id_customer_id_date__key" ON "schedule_service_appointments"("platform_id", "customer_id", "date", "shift_id");
