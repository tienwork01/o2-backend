-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_CUSTOMER_CARD';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_CUSTOMER_CARD';

-- AlterTable
ALTER TABLE "auth_service_users" ALTER COLUMN "avatar_url" DROP DEFAULT;

-- AlterTable
ALTER TABLE "schedule_service_schedules" ALTER COLUMN "avatar_url" DROP NOT NULL,
ALTER COLUMN "avatar_url" DROP DEFAULT;
