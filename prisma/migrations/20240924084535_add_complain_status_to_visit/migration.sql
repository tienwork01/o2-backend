-- AlterTable
ALTER TABLE "clinic_service_visits" ADD COLUMN     "is_complain" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "event_tracker_service_problem_events" ALTER COLUMN "platform_id" DROP NOT NULL;
