-- AlterTable
ALTER TABLE "call_service_call_logs" ADD COLUMN     "deadline" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "event_tracker_service_problem_events" ALTER COLUMN "platform_id" DROP NOT NULL;
