-- AlterEnum
ALTER TYPE "VisitType" ADD VALUE 'RETURN_AFTER_YEAR';

-- AlterTable
ALTER TABLE "schedule_service_appointments" ADD COLUMN     "visit_type" "VisitType";