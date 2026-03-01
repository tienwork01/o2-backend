-- CreateEnum
CREATE TYPE "CallTaskStatus" AS ENUM ('COMPLETE', 'INCOMPLETE');

-- AlterTable
ALTER TABLE "call_service_call_tasks" ADD COLUMN     "status" "CallTaskStatus" NOT NULL DEFAULT 'INCOMPLETE';
