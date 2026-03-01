/*
  Warnings:

  - Added the required column `product_id` to the `report_service_staff_order_commissions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "report_service_staff_order_commissions" ADD COLUMN     "product_id" INTEGER NOT NULL;
