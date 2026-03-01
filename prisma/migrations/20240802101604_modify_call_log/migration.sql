-- AlterTable
ALTER TABLE "call_service_call_logs" ALTER COLUMN "caller_id" DROP NOT NULL,
ALTER COLUMN "caller_name" DROP NOT NULL,
ALTER COLUMN "receiver_id" DROP NOT NULL,
ALTER COLUMN "receiver_name" DROP NOT NULL,
ALTER COLUMN "record" DROP NOT NULL,
ALTER COLUMN "status" SET DEFAULT 'PENDING';
