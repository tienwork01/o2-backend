/*
  Warnings:

  - You are about to drop the column `created_at` on the `integration_service_electronic_invoice_error_logs` table. All the data in the column will be lost.
  - You are about to drop the column `is_active` on the `integration_service_electronic_invoice_error_logs` table. All the data in the column will be lost.
  - You are about to drop the column `updated_at` on the `integration_service_electronic_invoice_error_logs` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "CampaignChannel" AS ENUM ('FACEBOOK', 'ZALO', 'TIKTOK', 'GOOGLE', 'THREADS', 'GMAIL');

-- AlterEnum
ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_LEAD_TYPE_SETTINGS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_LEAD_TYPES';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_LEAD_TYPE';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_LEAD_TYPE';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_LEAD_TYPE';
ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_CAMPAIGN_SETTINGS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_CAMPAIGNS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_CAMPAIGN';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_CAMPAIGN';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_CAMPAIGN';

-- CreateTable
CREATE TABLE "lead_service_lead_types" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "min_point" INTEGER NOT NULL,
    "max_point" INTEGER NOT NULL,
    "color" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_lead_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_service_campaigns" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "channel" "CampaignChannel" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_campaigns_pkey" PRIMARY KEY ("id")
);
