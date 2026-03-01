/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "ReportMetabaseType" AS ENUM ('DASHBOARD', 'CARD');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.

ALTER TYPE "PermissionNameType" ADD VALUE 'VIEW_ALL_REPORT_METABASE';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_REPORT_METABASE';


-- CreateTable
CREATE TABLE "report_service_metabases" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "metabase_id" INTEGER NOT NULL,
    "type" "ReportMetabaseType" NOT NULL DEFAULT 'CARD',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_metabases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_metabase_roles" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "report_metabase_id" INTEGER NOT NULL,
    "role_id" INTEGER NOT NULL,
    "role_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_metabase_roles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "report_service_metabases_platform_id_metabase_id_type_key" ON "report_service_metabases"("platform_id", "metabase_id", "type");

-- AddForeignKey
ALTER TABLE "report_service_metabase_roles" ADD CONSTRAINT "report_service_metabase_roles_report_metabase_id_fkey" FOREIGN KEY ("report_metabase_id") REFERENCES "report_service_metabases"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

