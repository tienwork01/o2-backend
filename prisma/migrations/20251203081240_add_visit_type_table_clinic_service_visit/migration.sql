ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_REPORT_CAPACITY_HISTORY_OPTION';
ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_SERVICE_CAPACITY_REPORT';

-- AlterTable
ALTER TABLE "clinic_service_visits" ADD COLUMN     "visit_type" "VisitType";

-- CreateTable
CREATE TABLE "report_service_capacity_history_options" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "staff_id" INTEGER NOT NULL,
    "staff_name" TEXT NOT NULL,
    "time_frame_day" SMALLINT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_capacity_history_options_pkey" PRIMARY KEY ("id")
);