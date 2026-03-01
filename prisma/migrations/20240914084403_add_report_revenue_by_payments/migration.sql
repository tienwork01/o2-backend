-- CreateTable
CREATE TABLE "report_service_revenue_by_payments" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "final_amount" BIGINT NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_revenue_by_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_revenue_entries" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "report_id" INTEGER NOT NULL,
    "payment_method_id" INTEGER NOT NULL,
    "amount" BIGINT NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_revenue_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "report_service_revenue_by_payments_platform_id_date_key" ON "report_service_revenue_by_payments"("platform_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "report_service_revenue_entries_platform_id_report_service_r_key" ON "report_service_revenue_entries"("platform_id", "report_id", "payment_method_id");

-- AddForeignKey
ALTER TABLE "report_service_revenue_entries" ADD CONSTRAINT "report_service_revenue_entries_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "report_service_revenue_by_payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_service_revenue_entries" ADD CONSTRAINT "report_service_revenue_entries_payment_method_id_fkey" FOREIGN KEY ("payment_method_id") REFERENCES "report_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
