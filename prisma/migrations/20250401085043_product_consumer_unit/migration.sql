/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "CategoryType" ADD VALUE 'product_consumer_unit';

-- AlterEnum
ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_PRODUCT_CONSUMER_UNITS';
