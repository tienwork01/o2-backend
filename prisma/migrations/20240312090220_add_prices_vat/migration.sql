-- CreateTable
CREATE TABLE "product_service_prices" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "customer_group_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "vat_id" INTEGER NOT NULL,
    "original_price" INTEGER NOT NULL,
    "selling_price" INTEGER NOT NULL,
    "start" TIMESTAMP(3) NOT NULL,
    "end" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_service_prices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_service_vat" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "rate" DOUBLE PRECISION NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_service_vat_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "product_service_prices" ADD CONSTRAINT "product_service_prices_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_service_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_prices" ADD CONSTRAINT "product_service_prices_customer_group_id_fkey" FOREIGN KEY ("customer_group_id") REFERENCES "product_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_prices" ADD CONSTRAINT "product_service_prices_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "product_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_prices" ADD CONSTRAINT "product_service_prices_vat_id_fkey" FOREIGN KEY ("vat_id") REFERENCES "product_service_vat"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
