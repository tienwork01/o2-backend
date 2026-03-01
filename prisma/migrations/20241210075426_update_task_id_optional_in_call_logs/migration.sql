
-- DropForeignKey
ALTER TABLE "call_service_call_logs" DROP CONSTRAINT "call_service_call_logs_task_id_fkey";

-- AlterTable
ALTER TABLE "call_service_call_logs" ALTER COLUMN "task_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "call_service_call_logs" ADD CONSTRAINT "call_service_call_logs_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "call_service_call_tasks"("id") ON DELETE SET NULL ON UPDATE CASCADE;
