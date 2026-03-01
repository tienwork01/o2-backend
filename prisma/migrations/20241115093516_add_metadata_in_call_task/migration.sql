-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CallTaskType" ADD VALUE 'NEW_CUSTOMER_TELESALES';
ALTER TYPE "CallTaskType" ADD VALUE 'NEW_CUSTOMER_CANCELLATION_TELESALES';
ALTER TYPE "CallTaskType" ADD VALUE 'NEW_CUSTOMER_NO_SHOW_TELESALES';

-- AlterTable
ALTER TABLE "call_service_call_tasks" ADD COLUMN     "metadata" JSONB;
