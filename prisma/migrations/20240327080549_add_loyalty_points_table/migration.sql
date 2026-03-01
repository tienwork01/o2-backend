-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_LOYALTY_POINTS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_LOYALTY_POINT';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_LOYALTY_POINT';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_LOYALTY_POINT';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_LOYALTY_POINTS';

-- AlterTable
ALTER TABLE "product_service_commission_types" ALTER COLUMN "updated_at" SET DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "product_service_commissions" ALTER COLUMN "updated_at" SET DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "product_service_prices" ALTER COLUMN "updated_at" SET DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "product_service_vat" ALTER COLUMN "updated_at" SET DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "product_service_tiers" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#E9EAED',
    "min_accumulated_point" INTEGER NOT NULL,
    "max_accumulated_point" INTEGER NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_tiers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_service_loyalty_points" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "tier_id" INTEGER NOT NULL,
    "earning_rate" DOUBLE PRECISION NOT NULL,
    "start" TIMESTAMP(3) NOT NULL,
    "end" TIMESTAMP(3) NOT NULL,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_loyalty_points_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "product_service_loyalty_points" ADD CONSTRAINT "product_service_loyalty_points_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_service_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_loyalty_points" ADD CONSTRAINT "product_service_loyalty_points_tier_id_fkey" FOREIGN KEY ("tier_id") REFERENCES "product_service_tiers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
