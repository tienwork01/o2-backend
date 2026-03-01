-- CreateTable
CREATE TABLE "product_service_product_types" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "color" VARCHAR(20) NOT NULL DEFAULT '#E9EAED',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_product_types_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "product_service_products" ADD CONSTRAINT "product_service_products_product_type_id_fkey" FOREIGN KEY ("product_type_id") REFERENCES "product_service_product_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
