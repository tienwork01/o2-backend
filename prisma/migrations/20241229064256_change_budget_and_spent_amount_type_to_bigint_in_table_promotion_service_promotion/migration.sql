/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "promotion_service_promotions" ALTER COLUMN "budget" SET DATA TYPE BIGINT,
ALTER COLUMN "spent_amount" SET DATA TYPE BIGINT;
