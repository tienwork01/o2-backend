-- CreateTable
CREATE TABLE "report_service_contact_channels" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "branch_name" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "contact_channel_id" INTEGER NOT NULL,
    "contact_channel_name" TEXT NOT NULL,
    "leads_count" INTEGER NOT NULL DEFAULT 0,
    "invoice_count" INTEGER NOT NULL DEFAULT 0,
    "conversion_rate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "first_order_revenue" BIGINT NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_contact_channels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_company_sources" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "branch_name" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "company_source_id" INTEGER NOT NULL,
    "company_source_name" TEXT NOT NULL,
    "leads_count" INTEGER NOT NULL DEFAULT 0,
    "invoice_count" INTEGER NOT NULL DEFAULT 0,
    "conversion_rate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "first_order_revenue" BIGINT NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_company_sources_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "report_service_contact_channels_date_platform_id_idx" ON "report_service_contact_channels"("date", "platform_id");

-- CreateIndex
CREATE INDEX "report_service_contact_channels_branch_id_platform_id_idx" ON "report_service_contact_channels"("branch_id", "platform_id");

-- CreateIndex
CREATE INDEX "report_service_company_sources_date_platform_id_idx" ON "report_service_company_sources"("date", "platform_id");

-- CreateIndex
CREATE INDEX "report_service_company_sources_branch_id_platform_id_idx" ON "report_service_company_sources"("branch_id", "platform_id");
