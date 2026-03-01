-- CreateEnum
CREATE TYPE "ProductGroup" AS ENUM ('MEDICINE', 'SERVICE', 'OTHER');

-- AlterTable
ALTER TABLE "product_service_products" ADD COLUMN     "group" "ProductGroup";