-- AlterEnum
ALTER TYPE "CategoryType" ADD VALUE 'routine';

-- AlterEnum
ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_PRODUCT_ROUTINES';

-- AlterTable
ALTER TABLE "product_service_products" ADD COLUMN     "routine_id" INTEGER;

-- AddForeignKey
ALTER TABLE "product_service_products" ADD CONSTRAINT "product_service_products_routine_id_fkey" FOREIGN KEY ("routine_id") REFERENCES "product_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
