-- 
-- CreateTable
CREATE TABLE "report_service_revenue_by_products" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "product_id" INTEGER NOT NULL,
    "product_name" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "uom_name" TEXT NOT NULL,
    "branch_name" TEXT NOT NULL,
    "group_name" TEXT NOT NULL,
    "total_quantity" INTEGER NOT NULL DEFAULT 0,
    "selling_price" BIGINT NOT NULL DEFAULT 0,
    "vat_rate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "vat_amount" BIGINT NOT NULL DEFAULT 0,
    "pre_tax_price" BIGINT NOT NULL DEFAULT 0,
    "total_amount" BIGINT NOT NULL DEFAULT 0,
    "total_discount" BIGINT NOT NULL DEFAULT 0,
    "final_amount" BIGINT NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_revenue_by_products_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "report_service_revenue_by_products_platform_id_date_sku_bra_key" ON "report_service_revenue_by_products"("platform_id", "date", "sku", "branch_name", "group_name", "vat_rate", "selling_price");
