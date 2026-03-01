-- CreateEnum
CREATE TYPE "ReviewType" AS ENUM ('STAFF', 'GUARD');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_REVIEWS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_REVIEW';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_REVIEW';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_REVIEW';

-- CreateTable
CREATE TABLE "clinic_service_reviews" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "visit_id" INTEGER NOT NULL,
    "ref_id" INTEGER,
    "ref_name" TEXT,
    "ref_category_id" INTEGER,
    "rating" INTEGER NOT NULL,
    "note" TEXT,
    "type" "ReviewType" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_reviews_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "clinic_service_reviews" ADD CONSTRAINT "clinic_service_reviews_visit_id_fkey" FOREIGN KEY ("visit_id") REFERENCES "clinic_service_visits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_reviews" ADD CONSTRAINT "clinic_service_reviews_ref_category_id_fkey" FOREIGN KEY ("ref_category_id") REFERENCES "clinic_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
