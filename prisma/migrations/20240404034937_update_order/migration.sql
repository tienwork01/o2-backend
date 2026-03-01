/*
  Warnings:

  - You are about to drop the column `afternoon_usage` on the `order_service_items` table. All the data in the column will be lost.
  - You are about to drop the column `dinner_usage` on the `order_service_items` table. All the data in the column will be lost.
  - You are about to drop the column `lunch_usage` on the `order_service_items` table. All the data in the column will be lost.
  - You are about to drop the column `morning_usage` on the `order_service_items` table. All the data in the column will be lost.
  - You are about to drop the column `note` on the `order_service_items` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "order_service_items" DROP COLUMN "afternoon_usage",
DROP COLUMN "dinner_usage",
DROP COLUMN "lunch_usage",
DROP COLUMN "morning_usage",
DROP COLUMN "note";

-- AlterTable
ALTER TABLE "order_service_orders" ALTER COLUMN "reference_code" DROP NOT NULL,
ALTER COLUMN "cashier_id" DROP NOT NULL,
ALTER COLUMN "cashier_name" DROP NOT NULL;
