/*
  Warnings:

  - Added the required column `uom_id` to the `clinic_service_prescription_items` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "clinic_service_prescription_items" ADD COLUMN     "uom_id" INTEGER NOT NULL;
