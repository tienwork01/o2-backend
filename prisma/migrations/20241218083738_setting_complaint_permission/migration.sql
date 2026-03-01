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


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_COMPLAINT_LEVEL';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_COMPLAINT_STATUS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_COMPLAINT_TITLE';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_COMPLAINT_TOPIC';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_COMPLAINT_CONTACT_SOURCE';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_COMPLAINT_SCOPE';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_COMPLAINT_GROUP_TOPIC';
