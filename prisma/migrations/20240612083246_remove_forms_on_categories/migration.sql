/*
  Warnings:

  - You are about to drop the `form_service_forms_categories` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "form_service_forms_categories" DROP CONSTRAINT "form_service_forms_categories_category_id_fkey";

-- DropForeignKey
ALTER TABLE "form_service_forms_categories" DROP CONSTRAINT "form_service_forms_categories_form_id_fkey";

-- DropTable
DROP TABLE "form_service_forms_categories";
