/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_PRESCRIPTION_DOSAGE_TIME';
