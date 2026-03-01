/*
  Warnings:

  - You are about to drop the column `uom_name` on the `warehouse_service_export_request_items` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[platform_id,code]` on the table `warehouse_service_export_requests` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_EXPORT_REQUEST';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_EXPORT_REQUEST';

-- AlterTable
ALTER TABLE "warehouse_service_export_request_items"
ALTER COLUMN "line_item_id" SET DEFAULT 0,
ALTER COLUMN "requested_quantity" SET DEFAULT 0,
ALTER COLUMN "exported_quantity" SET DEFAULT 0;

-- CreateIndex
CREATE UNIQUE INDEX "warehouse_service_export_requests_platform_id_code_key" ON "warehouse_service_export_requests"("platform_id", "code");
