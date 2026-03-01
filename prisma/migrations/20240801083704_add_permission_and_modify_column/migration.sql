/*
  Warnings:

  - Changed the type of `result_id` on the `call_service_call_logs` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_CALL_TASK';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_CALL_TASK';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_CALL_TASKS';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_CALL_LOG';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_CALL_LOG';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_CALL_LOGS';

-- AlterTable
ALTER TABLE "call_service_call_logs" DROP COLUMN "result_id",
ADD COLUMN     "result_id" INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE "call_service_call_logs" ADD CONSTRAINT "call_service_call_logs_result_id_fkey" FOREIGN KEY ("result_id") REFERENCES "call_service_call_results"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
