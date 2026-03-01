-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_PRODUCTS';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_PRODUCT';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_PRODUCT';

-- CreateTable
CREATE TABLE "product_service_products" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "avatar_url" TEXT NOT NULL,
    "sku" VARCHAR(50) NOT NULL,
    "barcode" TEXT,
    "name" TEXT NOT NULL,
    "accounting_name" TEXT,
    "technical_name" TEXT,
    "reference_code" TEXT NOT NULL,
    "description" TEXT,
    "category_id" INTEGER,
    "product_type_id" INTEGER NOT NULL,
    "average_completion_time" INTEGER,
    "unit_id" INTEGER NOT NULL,
    "origin_country" TEXT,
    "tax" DOUBLE PRECISION NOT NULL,
    "status" INTEGER NOT NULL,
    "volume" TEXT,
    "weight" TEXT,
    "shipping_weight" TEXT,
    "packaging_specification" TEXT,
    "utility" TEXT,
    "estimated_usage_time" TEXT,
    "usage_frequency" TEXT,
    "instruction" TEXT,
    "indication" TEXT,
    "unwanted_effect_and_countermeasure" TEXT,
    "ingredient" TEXT,
    "note" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_products_pkey" PRIMARY KEY ("id")
);
