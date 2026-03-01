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

ALTER TYPE "PermissionNameType" ADD VALUE 'GET_VISIT_SUMMARY';

-- AlterTable
ALTER TABLE "clinic_service_visits" ADD COLUMN     "test_comment" TEXT;

-- CreateTable
CREATE TABLE "clinic_service_test_images" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "visit_id" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "clinic_service_test_images_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "clinic_service_test_images" ADD CONSTRAINT "clinic_service_test_images_visit_id_fkey" FOREIGN KEY ("visit_id") REFERENCES "clinic_service_visits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
