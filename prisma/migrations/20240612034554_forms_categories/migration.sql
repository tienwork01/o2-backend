/*
  Warnings:

  - You are about to drop the `_FormServiceCategoryToFormServiceForm` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "_FormServiceCategoryToFormServiceForm" DROP CONSTRAINT "_FormServiceCategoryToFormServiceForm_A_fkey";

-- DropForeignKey
ALTER TABLE "_FormServiceCategoryToFormServiceForm" DROP CONSTRAINT "_FormServiceCategoryToFormServiceForm_B_fkey";

-- DropTable
DROP TABLE "_FormServiceCategoryToFormServiceForm";

-- CreateTable
CREATE TABLE "form_service_forms_categories" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "form_id" INTEGER NOT NULL,
    "category_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "form_service_forms_categories_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "form_service_forms_categories" ADD CONSTRAINT "form_service_forms_categories_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "form_service_forms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_service_forms_categories" ADD CONSTRAINT "form_service_forms_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "form_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
