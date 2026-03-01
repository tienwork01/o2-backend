-- CreateEnum
CREATE TYPE "AppointmentStatus" AS ENUM ('ON_TIME', 'OFF_TIME', 'NO_APPOINTMENT');

-- AlterTable
ALTER TABLE "clinic_service_visits" ADD COLUMN     "appointment_status" "AppointmentStatus" NOT NULL DEFAULT 'NO_APPOINTMENT';
