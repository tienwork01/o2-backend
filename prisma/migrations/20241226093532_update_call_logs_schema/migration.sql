-- AlterTable
ALTER TABLE "call_service_call_logs" ALTER COLUMN "caller_phone" DROP NOT NULL,
ALTER COLUMN "receiver_phone" DROP NOT NULL;
