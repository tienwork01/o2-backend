/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "FieldType" ADD VALUE 'GROUP_SECTION';

-- AlterEnum
ALTER TYPE "FormType" ADD VALUE 'INFORMATION_COLLECTION_V2';
ALTER TYPE "FormType" ADD VALUE 'CHECKUP_RESULT_V2';