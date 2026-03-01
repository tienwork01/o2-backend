-- AlterTable
ALTER TABLE "event_tracker_service_problem_events" ADD COLUMN     "user_id" INTEGER,
ALTER COLUMN "platform_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "event_tracker_service_problem_events" ADD COLUMN     "user_name" TEXT;
