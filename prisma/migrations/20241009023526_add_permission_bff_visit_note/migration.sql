-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_ALL_VISIT_NOTES';
ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_MY_VISIT_NOTES';
