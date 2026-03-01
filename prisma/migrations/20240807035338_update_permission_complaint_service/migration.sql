-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_COMPLAINT';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_COMPLAINT';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_COMPLAINT';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_COMPLAINT';

-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "complaint_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
