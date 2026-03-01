-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_STAFF_COMMISSION_ORDER_REPORT';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_STAFF_COMMISSION_ORDER_GROUP_STAFF_REPORT';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_STAFF_COMMISSION_ORDER_GROUP_PRODUCT_REPORT';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_CLINIC_USAGE_COMMISSION_DETAILS_REPORT';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_CLINIC_USAGE_COMMISSION_BY_STAFF_REPORT';
