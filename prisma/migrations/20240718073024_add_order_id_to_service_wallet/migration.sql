/*
  Warnings:

  - Added the required column `order_id` to the `clinic_service_service_wallets` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "clinic_service_service_wallets" ADD COLUMN     "order_id" INTEGER NOT NULL;
