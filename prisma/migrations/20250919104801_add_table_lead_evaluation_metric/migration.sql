/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_EVALUATION_METRIC_SETTINGS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_EVALUATION_METRIC';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_EVALUATION_METRIC';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_EVALUATION_METRIC';
ALTER TYPE "PermissionNameType" ADD VALUE 'DELETE_EVALUATION_METRIC';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_EVALUATION_METRIC_INDICATOR';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_EVALUATION_METRIC_INDICATOR';
ALTER TYPE "PermissionNameType" ADD VALUE 'DELETE_EVALUATION_METRIC_INDICATOR';

-- CreateTable
CREATE TABLE "lead_service_evaluation_metrics" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_evaluation_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_service_evaluation_metric_indicators" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "metric_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "point" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_evaluation_metric_indicators_pkey" PRIMARY KEY ("id")
);


-- AddForeignKey
ALTER TABLE "lead_service_evaluation_metric_indicators" ADD CONSTRAINT "lead_service_evaluation_metric_indicators_metric_id_fkey" FOREIGN KEY ("metric_id") REFERENCES "lead_service_evaluation_metrics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
