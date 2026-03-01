/*
  Warnings:

  - You are about to drop the column `description` on the `form_service_fields` table. All the data in the column will be lost.
  - You are about to drop the column `required` on the `form_service_fields` table. All the data in the column will be lost.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "FieldType" ADD VALUE 'CHECKBOX_TEXT';
ALTER TYPE "FieldType" ADD VALUE 'GROUP';

-- AlterEnum
ALTER TYPE "FormType" ADD VALUE 'INFORMATION_COLLECTION';

-- AlterTable
ALTER TABLE "form_service_fields" DROP COLUMN "description",
DROP COLUMN "required";

-- AlterTable
ALTER TABLE "form_service_forms" ADD COLUMN     "title_ids" INTEGER[];
