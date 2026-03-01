/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "PurchasingConfigurationType" AS ENUM ('NUMBER_OF_DAYS_TO_CALCULATE_SALES_SPEED', 'MINIMUM_PROJECTED_NUMBER_OF_DAYS_TO_PURCHASE', 'MAXIMUM_PROJECTED_NUMBER_OF_DAYS_TO_PURCHASE');

-- CreateTable
CREATE TABLE "purchasing_service_configurations" (
    "platform_id" INTEGER NOT NULL,
    "id" SERIAL NOT NULL,
    "name" "PurchasingConfigurationType" NOT NULL,
    "value" INTEGER NOT NULL,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "purchasing_service_configurations_pkey" PRIMARY KEY ("id")
);

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_PURCHASING_CONFIGURATIONS';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_PURCHASING_CONFIGURATION';
