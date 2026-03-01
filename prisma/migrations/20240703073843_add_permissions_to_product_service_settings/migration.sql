-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_APPOINTMENT_PRODUCT_SERVICE_SETTINGS';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_APPOINTMENT_PRODUCT_SERVICE_SETTING';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_APPOINTMENT_PRODUCT_SERVICE_SETTING';
