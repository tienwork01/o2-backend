-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_COMMISSIONS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_COMMISSION';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_COMMISSION';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_COMMISSION';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_COMMISSIONS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_COMMISSION_TYPES';

-- CreateTable
CREATE TABLE "product_service_commission_types" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_service_commission_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_service_commissions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "type_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "title_id" INTEGER NOT NULL,
    "commission_rate" DOUBLE PRECISION NOT NULL,
    "commission_cash" INTEGER NOT NULL,
    "start" TIMESTAMP(3) NOT NULL,
    "end" TIMESTAMP(3) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_service_commissions_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "product_service_commissions" ADD CONSTRAINT "product_service_commissions_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_service_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_commissions" ADD CONSTRAINT "product_service_commissions_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "product_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_commissions" ADD CONSTRAINT "product_service_commissions_typeId_fkey" FOREIGN KEY ("type_id") REFERENCES "product_service_commission_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
