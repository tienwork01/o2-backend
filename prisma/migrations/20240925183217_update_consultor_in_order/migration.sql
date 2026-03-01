-- AlterEnum
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_CONSULTOR';

-- AlterTable
ALTER TABLE "event_tracker_service_problem_events" ALTER COLUMN "platform_id" DROP NOT NULL;
