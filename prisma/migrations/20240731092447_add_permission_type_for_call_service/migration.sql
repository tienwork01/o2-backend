/*
  Warnings:

  - A unique constraint covering the columns `[platform_id,title_id]` on the table `call_service_assigned_titles` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[platform_id,name]` on the table `call_service_call_results` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_CALL_RESULT';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_CALL_RESULT';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_CALL_RESULTS';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_ASSIGNED_TITLE';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_ASSIGNED_TITLE';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_ASSIGNED_TITLES';

-- AlterTable
CREATE SEQUENCE call_service_assigned_titles_id_seq;
ALTER TABLE "call_service_assigned_titles" ALTER COLUMN "id" SET DEFAULT nextval('call_service_assigned_titles_id_seq');
ALTER SEQUENCE call_service_assigned_titles_id_seq OWNED BY "call_service_assigned_titles"."id";

-- AlterTable
CREATE SEQUENCE call_service_call_logs_id_seq;
ALTER TABLE "call_service_call_logs" ALTER COLUMN "id" SET DEFAULT nextval('call_service_call_logs_id_seq');
ALTER SEQUENCE call_service_call_logs_id_seq OWNED BY "call_service_call_logs"."id";

-- AlterTable
CREATE SEQUENCE call_service_call_results_id_seq;
ALTER TABLE "call_service_call_results" ALTER COLUMN "id" SET DEFAULT nextval('call_service_call_results_id_seq');
ALTER SEQUENCE call_service_call_results_id_seq OWNED BY "call_service_call_results"."id";

-- AlterTable
CREATE SEQUENCE call_service_call_tasks_id_seq;
ALTER TABLE "call_service_call_tasks" ALTER COLUMN "id" SET DEFAULT nextval('call_service_call_tasks_id_seq');
ALTER SEQUENCE call_service_call_tasks_id_seq OWNED BY "call_service_call_tasks"."id";

-- CreateIndex
CREATE UNIQUE INDEX "call_service_assigned_titles_platform_id_title_id_key" ON "call_service_assigned_titles"("platform_id", "title_id");

-- CreateIndex
CREATE UNIQUE INDEX "call_service_call_results_platform_id_name_key" ON "call_service_call_results"("platform_id", "name");
