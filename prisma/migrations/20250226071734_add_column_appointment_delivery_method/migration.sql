/*
  Warnings:

  - The values [GET_PROMOTION_ORDERS,EXPORT_TASK_LOGS] on the enum `PermissionNameType` will be removed. If these variants are still used in the database, this will fail.
  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "AppointmentDeliveryMethod" AS ENUM ('SMS', 'ZALO');

-- AlterTable
ALTER TABLE "customer_service_customers" ADD COLUMN     "appointment_delivery_method" "AppointmentDeliveryMethod" DEFAULT 'ZALO'