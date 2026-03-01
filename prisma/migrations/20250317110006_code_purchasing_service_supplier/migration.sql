/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "purchasing_service_suppliers" ADD COLUMN     "code" TEXT NOT NULL DEFAULT '';
