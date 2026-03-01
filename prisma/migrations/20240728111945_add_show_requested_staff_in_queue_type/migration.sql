-- AlterTable
ALTER TABLE "clinic_service_queue_types" ADD COLUMN     "show_requested_doctor" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "show_requested_nursing" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "show_printed_status" BOOLEAN NOT NULL DEFAULT false;
