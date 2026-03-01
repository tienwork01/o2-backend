/*
  Warnings:

  - Added the required column `staff_title_id` to the `clinic_service_queue_staffs` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_QUEUE_TYPE';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_QUEUE_TYPE';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_QUEUE_TYPE';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_QUEUE';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_QUEUE';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_QUEUE';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_PRIORITIZED_EXAMINATION_COUNTS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_PRIORITIZED_EXAMINATION_COUNT';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_PRIORITIZED_EXAMINATION_COUNT';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_PRIORITIZED_EXAMINATION_COUNT';

-- AlterTable
ALTER TABLE "clinic_service_queue_staffs" ADD COLUMN     "staff_title_id" INTEGER NOT NULL;

-- CreateTable
CREATE TABLE "clinic_service_prioritized_examination_counts" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "prioritized_examination_count" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_prioritized_examination_counts_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "clinic_service_queue_staffs" ADD CONSTRAINT "clinic_service_queue_staffs_staff_title_id_fkey" FOREIGN KEY ("staff_title_id") REFERENCES "clinic_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
