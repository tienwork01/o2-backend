-- CreateEnum
CREATE TYPE "VisitMovementStatus" AS ENUM ('NOT_SERVED', 'SERVING', 'SERVED');

-- AlterTable
ALTER TABLE "clinic_service_queue_staffs" ADD COLUMN     "is_receiving" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "clinic_service_queues" ADD COLUMN     "is_receiving" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "clinic_service_visit_movements" ADD COLUMN     "status" "VisitMovementStatus" NOT NULL DEFAULT 'NOT_SERVED';

-- AlterTable
ALTER TABLE "clinic_service_visits" ADD COLUMN     "pin" TEXT;
