-- CreateTable
CREATE TABLE IF NOT EXISTS "report_service_first_order_commissions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "order_id" INTEGER NOT NULL,
    "order_code" TEXT NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT,
    "customer_email" TEXT,
    "order_total_amount" BIGINT NOT NULL,
    "order_paid_at" TIMESTAMP(3) NOT NULL,
    "creator_id_of_customer" INTEGER NOT NULL,
    "creator_name_of_customer" TEXT NOT NULL,
    "creator_title_id_of_customer" INTEGER NOT NULL,
    "creator_title_name_of_customer" TEXT NOT NULL,
    "has_vip_service" BOOLEAN NOT NULL,
    "vip_service_type_id" INTEGER,
    "vip_service_type_name" TEXT,
    "vip_service_products" JSONB NOT NULL,
    "vip_service_commission_amount" BIGINT NOT NULL,
    "order_commission_amount" BIGINT NOT NULL,
    "total_commission_amount" BIGINT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_first_order_commissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "report_service_vip_service_type_commission_amounts" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "service_type_id" INTEGER NOT NULL,
    "report_id" INTEGER NOT NULL,
    "commission_amount" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_vip_service_type_commission_amounts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "report_service_vip_service_type_commission_amounts_platform_key" ON "report_service_vip_service_type_commission_amounts"("platform_id", "service_type_id", "report_id");

-- AddForeignKey
ALTER TABLE "report_service_vip_service_type_commission_amounts" ADD CONSTRAINT "report_service_vip_service_type_commission_amounts_service_fkey" FOREIGN KEY ("service_type_id") REFERENCES "report_service_vip_service_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateIndex
CREATE INDEX "order_service_items_order_id_idx" ON "order_service_items"("order_id");

-- CreateIndex
CREATE INDEX "order_service_payments_created_at_idx" ON "order_service_payments"("created_at");

-- RenameIndex
-- ALTER INDEX "report_service_revenue_entries_platform_id_report_service_r_key" RENAME TO "report_service_revenue_entries_platform_id_report_id_paymen_key";
