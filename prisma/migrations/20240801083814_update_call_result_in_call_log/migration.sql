-- DropForeignKey
ALTER TABLE "call_service_call_logs" DROP CONSTRAINT "call_service_call_logs_result_id_fkey";

-- AlterTable
ALTER TABLE "call_service_call_logs" ALTER COLUMN "result_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "call_service_call_logs" ADD CONSTRAINT "call_service_call_logs_result_id_fkey" FOREIGN KEY ("result_id") REFERENCES "call_service_call_results"("id") ON DELETE SET NULL ON UPDATE CASCADE;
