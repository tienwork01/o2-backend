/*
  Warnings:

  - A unique constraint covering the columns `[name]` on the table `auth_service_permissions` will be added. If there are existing duplicate values, this will fail.
  - Changed the type of `name` on the `auth_service_permissions` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `code` on the `auth_service_permissions` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/

ALTER TABLE "auth_service_permissions" 
  RENAME COLUMN "name" TO "swap_column";

ALTER TABLE "auth_service_permissions" 
  RENAME COLUMN "code" TO "name";

ALTER TABLE "auth_service_permissions"
  RENAME COLUMN "swap_column" TO "code";

-- RenameIndex
ALTER INDEX "auth_service_permissions_code_key" RENAME TO "auth_service_permissions_name_key";

-- AlterEnum
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_PERMISSION';

/*
Warnings:

- A unique constraint covering the columns `[code]` on the table `auth_service_permissions` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "auth_service_permissions_name_key";

-- CreateIndex
CREATE UNIQUE INDEX "auth_service_permissions_code_key" ON "auth_service_permissions"("code");
