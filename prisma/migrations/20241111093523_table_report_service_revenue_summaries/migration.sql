-- CreateTable
CREATE TABLE "report_service_revenue_summaries" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "branch_name" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "amount" BIGINT NOT NULL DEFAULT 0,
    "new_customer_count" INTEGER NOT NULL DEFAULT 0,
    "old_customer_count" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_revenue_summaries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "report_service_revenue_summaries_platform_id_date_idx" ON "report_service_revenue_summaries"("platform_id", "date");

-- CreateIndex
CREATE INDEX "report_service_revenue_summaries_platform_id_branch_id_idx" ON "report_service_revenue_summaries"("platform_id", "branch_id");
