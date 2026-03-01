/*
  Warnings:

  - The `status` column on the `order_service_orders` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('NEW', 'PAID', 'UNPAID', 'CANCEL');

-- AlterTable
ALTER TABLE "order_service_orders" DROP COLUMN "status",
ADD COLUMN     "status" "OrderStatus" NOT NULL DEFAULT 'NEW';
