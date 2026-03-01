/*
  Warnings:

  - Added the required column `platform_id` to the `clinic_service_image` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "clinic_service_image" ADD COLUMN     "platform_id" INTEGER NOT NULL;
