/*
  Warnings:

  - You are about to drop the column `value` on the `form_service_field_responses` table. All the data in the column will be lost.
  - Added the required column `metadata` to the `form_service_field_responses` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "form_service_field_responses" DROP COLUMN "value",
ADD COLUMN     "metadata" JSONB NOT NULL;
