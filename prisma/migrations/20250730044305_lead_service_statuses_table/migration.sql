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


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_LEADS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_LEAD';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_LEAD';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_LEAD';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_LEADS';
ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_LEADS';
ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_MY_LEAD';
ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_ALL_LEAD';
ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_LEAD_STATUS_SETTINGS';

-- CreateTable
CREATE TABLE "lead_service_categories" (
    "id" INTEGER NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "address" TEXT,
    "color" VARCHAR(100),
    "category_type" "CategoryType" NOT NULL,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_service_statuses" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "title_id" INTEGER,
    "color" VARCHAR(100),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_statuses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_service_status_workflows" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_status_workflows_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_service_status_workflow_transitions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "workflow_id" INTEGER NOT NULL,
    "from_status_id" INTEGER NOT NULL,
    "to_status_id" INTEGER NOT NULL,
    "conditions" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_status_workflow_transitions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "lead_service_status_workflow_transitions_workflow_id_from_s_key" ON "lead_service_status_workflow_transitions"("workflow_id", "from_status_id", "to_status_id");

-- AddForeignKey
ALTER TABLE "lead_service_statuses" ADD CONSTRAINT "lead_service_statuses_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "lead_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_status_workflow_transitions" ADD CONSTRAINT "lead_service_status_workflow_transitions_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "lead_service_status_workflows"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_status_workflow_transitions" ADD CONSTRAINT "lead_service_status_workflow_transitions_from_status_id_fkey" FOREIGN KEY ("from_status_id") REFERENCES "lead_service_statuses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_status_workflow_transitions" ADD CONSTRAINT "lead_service_status_workflow_transitions_to_status_id_fkey" FOREIGN KEY ("to_status_id") REFERENCES "lead_service_statuses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
