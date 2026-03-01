-- CreateEnum
CREATE TYPE "CommissionUnit" AS ENUM ('NONE', 'CONVERSION_BY_DISCOUNTED_PRICE');

-- AlterTable
ALTER TABLE "product_service_products" ADD COLUMN     "commission_unit" "CommissionUnit" NOT NULL DEFAULT 'NONE';
