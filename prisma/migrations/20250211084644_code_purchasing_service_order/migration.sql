/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `code` to the `purchasing_service_orders` table without a default value. This is not possible if the table is not empty.
  - Added the required column `creator_id` to the `purchasing_service_orders` table without a default value. This is not possible if the table is not empty.
  - Added the required column `creator_name` to the `purchasing_service_orders` table without a default value. This is not possible if the table is not empty.

*/

-- AlterTable
ALTER TABLE "purchasing_service_orders" ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "creator_id" INTEGER NOT NULL,
ADD COLUMN     "creator_name" TEXT NOT NULL;
