-- AlterEnum
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_SCREENS';

-- AlterTable
ALTER TABLE "auth_service_permissions" ALTER COLUMN "screen" SET DATA TYPE TEXT;
