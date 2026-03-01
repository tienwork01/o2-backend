-- CreateTable
CREATE TABLE "report_service_report_types" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_report_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_vip_service_types" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "highlight" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_vip_service_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_vip_services" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "product_name" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "uom_id" INTEGER NOT NULL,
    "uom_name" TEXT NOT NULL,
    "type" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_vip_services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_vip_service_commissions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "service_id" INTEGER NOT NULL,
    "report_id" INTEGER NOT NULL,
    "commission_amount" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_vip_service_commissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_commission_titles" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "title_id" INTEGER NOT NULL,
    "report_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_commission_titles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_commission_order_amounts" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "min_amount" INTEGER NOT NULL,
    "max_amount" INTEGER NOT NULL,
    "report_id" INTEGER NOT NULL,
    "commission_amount" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_commission_order_amounts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "report_service_report_types_platform_id_code_key" ON "report_service_report_types"("platform_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "report_service_vip_service_types_platform_id_code_key" ON "report_service_vip_service_types"("platform_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "report_service_vip_services_platform_id_product_id_key" ON "report_service_vip_services"("platform_id", "product_id");

-- CreateIndex
CREATE UNIQUE INDEX "report_service_vip_service_commissions_platform_id_service__key" ON "report_service_vip_service_commissions"("platform_id", "service_id", "report_id");

-- CreateIndex
CREATE UNIQUE INDEX "report_service_commission_titles_platform_id_title_id_repor_key" ON "report_service_commission_titles"("platform_id", "title_id", "report_id");

-- CreateIndex
CREATE UNIQUE INDEX "report_service_commission_order_amounts_platform_id_min_amo_key" ON "report_service_commission_order_amounts"("platform_id", "min_amount", "max_amount");

-- AddForeignKey
ALTER TABLE "report_service_vip_services" ADD CONSTRAINT "report_service_vip_services_type_fkey" FOREIGN KEY ("type") REFERENCES "report_service_vip_service_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_service_vip_service_commissions" ADD CONSTRAINT "report_service_vip_service_commissions_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "report_service_vip_services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_service_vip_service_commissions" ADD CONSTRAINT "report_service_vip_service_commissions_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "report_service_report_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_service_commission_titles" ADD CONSTRAINT "report_service_commission_titles_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "report_service_report_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_service_commission_order_amounts" ADD CONSTRAINT "report_service_commission_order_amounts_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "report_service_report_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
