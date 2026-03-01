/*
  Warnings:

  - Added the required column `creator_avatar` to the `customer_service_notes` table without a default value. This is not possible if the table is not empty.
  - Added the required column `creator_name` to the `customer_service_notes` table without a default value. This is not possible if the table is not empty.
  - Added the required column `creator_phone` to the `customer_service_notes` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "customer_service_notes" ADD COLUMN     "creator_avatar" TEXT,
ADD COLUMN     "creator_name" TEXT NOT NULL,
ADD COLUMN     "creator_phone" TEXT NOT NULL;
