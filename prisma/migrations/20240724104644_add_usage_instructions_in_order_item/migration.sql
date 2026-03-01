-- AlterTable
ALTER TABLE "order_service_items" ADD COLUMN     "afternoon_dosage" TEXT,
ADD COLUMN     "doctor_notes" TEXT,
ADD COLUMN     "evening_dosage" TEXT,
ADD COLUMN     "morning_dosage" TEXT,
ADD COLUMN     "noon_dosage" TEXT,
ADD COLUMN     "usage_instructions" TEXT;
