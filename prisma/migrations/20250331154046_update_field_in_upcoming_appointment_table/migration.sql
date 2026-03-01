/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/

-- AlterTable
ALTER TABLE "customer_service_upcoming_appointments" ALTER COLUMN "date" DROP NOT NULL,
ALTER COLUMN "shift_id" DROP NOT NULL,
ALTER COLUMN "shift_start" DROP NOT NULL,
ALTER COLUMN "shift_end" DROP NOT NULL;