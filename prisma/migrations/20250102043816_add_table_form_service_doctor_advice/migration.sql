/*
  Warnings:

  - You are about to drop the column `promotionStatus` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - You are about to drop the column `promotionType` on the `promotion_service_promotions` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `promotion_type` to the `promotion_service_promotions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_DOCTOR_ADVICES';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_DOCTOR_ADVICE';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_DOCTOR_ADVICE';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_DOCTOR_ADVICE';

-- CreateTable
CREATE TABLE "FormServiceDoctorAdvice" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "advice" TEXT NOT NULL,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FormServiceDoctorAdvice_pkey" PRIMARY KEY ("id")
);
