-- AlterEnum	
-- This migration adds more than one value to an enum.	
-- With PostgreSQL versions 11 and earlier, this is not possible	
-- in a single migration. This can be worked around by creating	
-- multiple migrations, each migration adding only one value to	
-- the enum.	


ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_PRODUCT_CATEGORY';	
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_PRODUCT_CATEGORY';	
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_PRODUCT_CATEGORIES';	

-- CreateTable	
CREATE TABLE "product_service_product_category" (	
    "id" SERIAL NOT NULL,	
    "platform_id" INTEGER NOT NULL,	
    "parent_id" INTEGER,	
    "name" VARCHAR(255) NOT NULL,	
    "left" INTEGER NOT NULL,	
    "right" INTEGER NOT NULL,	
    "is_active" BOOLEAN NOT NULL DEFAULT true,	
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,	
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,	

    CONSTRAINT "product_service_product_category_pkey" PRIMARY KEY ("id")	
);	

-- CreateIndex	
CREATE INDEX "product_service_product_category_platform_id_parent_id_idx" ON "product_service_product_category"("platform_id", "parent_id");	
