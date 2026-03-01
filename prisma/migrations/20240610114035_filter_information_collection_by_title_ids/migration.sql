-- CreateTable
CREATE TABLE "form_service_categories" (
    "id" INTEGER NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "address" TEXT,
    "color" VARCHAR(20),
    "category_type" "CategoryType" NOT NULL,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "form_service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_FormServiceCategoryToFormServiceForm" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "_FormServiceCategoryToFormServiceForm_AB_unique" ON "_FormServiceCategoryToFormServiceForm"("A", "B");

-- CreateIndex
CREATE INDEX "_FormServiceCategoryToFormServiceForm_B_index" ON "_FormServiceCategoryToFormServiceForm"("B");

-- AddForeignKey
ALTER TABLE "_FormServiceCategoryToFormServiceForm" ADD CONSTRAINT "_FormServiceCategoryToFormServiceForm_A_fkey" FOREIGN KEY ("A") REFERENCES "form_service_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FormServiceCategoryToFormServiceForm" ADD CONSTRAINT "_FormServiceCategoryToFormServiceForm_B_fkey" FOREIGN KEY ("B") REFERENCES "form_service_forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
