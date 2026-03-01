-- AlterEnum
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_REPORT_CLINIC_USAGE';

-- AlterTable
ALTER TABLE "report_service_clinic_usages" ADD COLUMN     "is_approved" BOOLEAN DEFAULT true;
