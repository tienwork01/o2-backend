-- AlterEnum
ALTER TYPE "CategoryType" ADD VALUE 'complaint_group_topic';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_COMPLAINT_GROUP_TOPIC';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_COMPLAINT_GROUP_TOPIC';
