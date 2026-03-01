-- CreateEnum
CREATE TYPE "VisitType" AS ENUM ('NEW', 'REVISIT', 'PROCEDURE');

ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_PRODUCT_SERVICE_VISIT_TYPES';

-- CreateTable
CREATE TABLE "category_service_product_service_titles" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_service_id" INTEGER NOT NULL,
    "title_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "category_service_product_service_titles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "category_service_product_service_visit_types" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_service_id" INTEGER NOT NULL,
    "title_id" INTEGER NOT NULL,
    "visit_type" "VisitType" NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "category_service_product_service_visit_types_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "category_service_product_service_titles" ADD CONSTRAINT "category_service_product_service_titles_product_service_id_fkey" FOREIGN KEY ("product_service_id") REFERENCES "category_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "category_service_product_service_titles" ADD CONSTRAINT "category_service_product_service_titles_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "category_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "category_service_product_service_visit_types" ADD CONSTRAINT "category_service_product_service_visit_types_product_servi_fkey" FOREIGN KEY ("product_service_id") REFERENCES "category_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "category_service_product_service_visit_types" ADD CONSTRAINT "category_service_product_service_visit_types_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "category_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
