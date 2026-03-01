/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.

ALTER TYPE "PermissionNameType" ADD VALUE 'VIEW_CUSTOMER_LATE_ARRIVAL_REPORT';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_CUSTOMER_LATE_ARRIVAL_REPORT';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_CUSTOMER_ATTRITION_REASON';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_CUSTOMER_ATTRITION_BASIS';

-- CreateTable
CREATE TABLE "report_service_attrition_reasons" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_attrition_reasons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_attrition_bases" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_attrition_bases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_customer_attrition_reasons" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "reason_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_customer_attrition_reasons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_customer_attrition_bases" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "basis_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_customer_attrition_bases_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "report_service_customer_attrition_reasons" ADD CONSTRAINT "report_service_customer_attrition_reasons_reason_id_fkey" FOREIGN KEY ("reason_id") REFERENCES "report_service_attrition_reasons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_service_customer_attrition_bases" ADD CONSTRAINT "report_service_customer_attrition_bases_basis_id_fkey" FOREIGN KEY ("basis_id") REFERENCES "report_service_attrition_bases"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
