ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_SERVICE_CAPACITY_CLINIC_REPORT';

-- AlterTable
ALTER TABLE "report_service_capacity_history_options" DROP COLUMN "staff_id",
DROP COLUMN "staff_name";