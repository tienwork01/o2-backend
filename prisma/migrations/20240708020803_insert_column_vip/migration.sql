-- AlterTable
ALTER TABLE "product_service_products" ADD COLUMN     "is_vip" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "mobile_name" TEXT,
ADD COLUMN     "usage" TEXT;
