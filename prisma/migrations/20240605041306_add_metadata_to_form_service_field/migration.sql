/*
  Warnings:

  - You are about to drop the `form_service_field_suggestions` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "form_service_field_suggestions" DROP CONSTRAINT "form_service_field_suggestions_field_id_fkey";

-- AlterTable
ALTER TABLE "form_service_fields" ADD COLUMN     "metadata" JSONB;

-- DropTable
DROP TABLE "form_service_field_suggestions";
