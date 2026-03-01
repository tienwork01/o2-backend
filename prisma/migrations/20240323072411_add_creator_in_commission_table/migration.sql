/*
  Warnings:

  - Added the required column `creator_id` to the `product_service_commissions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `creator_name` to the `product_service_commissions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "product_service_commissions" ADD COLUMN     "creator_id" INTEGER NOT NULL,
ADD COLUMN     "creator_name" TEXT NOT NULL;
