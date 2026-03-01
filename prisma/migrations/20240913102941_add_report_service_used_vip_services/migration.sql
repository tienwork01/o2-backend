/*
  Warnings:

  - Added the required column `platform_id` to the `report_service_used_vip_services` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "report_service_used_vip_services" ADD COLUMN     "platform_id" INTEGER NOT NULL;
