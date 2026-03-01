-- CreateEnum
CREATE TYPE "ServiceUsage" AS ENUM ('DOING', 'DONE', 'CANCELED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_SERVICE_WALLET';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_SERVICE_WALLET';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_SERVICE_WALLET';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_SERVICE_USAGE';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_SERVICE_USAGE';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_SERVICE_USAGE';

-- CreateTable
CREATE TABLE "clinic_service_service_wallets" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "product_id" INTEGER NOT NULL,
    "product_name" TEXT NOT NULL,
    "combo_id" INTEGER,
    "combo_name" TEXT,
    "available_quantity" INTEGER NOT NULL,
    "note" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_service_wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_service_service_usages" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "visit_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "note" TEXT,
    "status" "ServiceUsage" NOT NULL DEFAULT 'DOING',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_service_usages_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "clinic_service_service_usages" ADD CONSTRAINT "clinic_service_service_usages_visit_id_fkey" FOREIGN KEY ("visit_id") REFERENCES "clinic_service_visits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_service_usages" ADD CONSTRAINT "clinic_service_service_usages_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "clinic_service_service_wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
