/*
  Warnings:

  - Added the required column `code` to the `clinic_service_prescriptions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "clinic_service_prescriptions" ADD COLUMN     "code" TEXT NOT NULL;
