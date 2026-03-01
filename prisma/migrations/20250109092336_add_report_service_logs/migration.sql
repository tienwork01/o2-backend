/*
  Warnings:

  - The values [GET_PROMOTION_ORDERS,EXPORT_TASK_LOGS] on the enum `PermissionNameType` will be removed. If these variants are still used in the database, this will fail.
  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
CREATE TYPE "ReportServiceLogStatus" AS ENUM ('SUCCESS', 'FAILED');

-- CreateTable
CREATE TABLE "report_service_logs" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3) NOT NULL,
    "status" "ReportServiceLogStatus" NOT NULL,
    "type" TEXT NOT NULL,
    "params" JSONB,
    "message" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_logs_pkey" PRIMARY KEY ("id")
);
