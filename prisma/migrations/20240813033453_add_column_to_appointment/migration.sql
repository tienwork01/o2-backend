-- CreateEnum
CREATE TYPE "AppointmentType" AS ENUM ('REGULAR', 'FOLLOW_UP');

-- AlterTable
ALTER TABLE "schedule_service_appointments" ADD COLUMN     "type" "AppointmentType" NOT NULL DEFAULT 'REGULAR';
