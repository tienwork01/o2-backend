-- AlterTable
ALTER TABLE "clinic_service_queues" ADD COLUMN     "average_reception_time_with_exam" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "average_reception_time_without_exam" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "max_waiting_time" INTEGER NOT NULL DEFAULT 0;