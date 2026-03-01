/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "FormType" ADD VALUE 'OUTPATIENT_MEDICAL_RECORD_V2';
