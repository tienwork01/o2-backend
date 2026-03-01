-- CreateTable
CREATE TABLE "report_service_new_leads" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "group" TEXT NOT NULL,
    "tier" TEXT NOT NULL,
    "student_due_date" TIMESTAMP(3),
    "sex" TEXT,
    "birth" TIMESTAMP(3),
    "province" TEXT,
    "district" TEXT,
    "ward" TEXT,
    "address" TEXT,
    "accumulated_point" INTEGER NOT NULL DEFAULT 0,
    "contact_channel" TEXT,
    "company_source" TEXT,
    "assigned_staffs" TEXT,
    "visit_count" INTEGER NOT NULL DEFAULT 0,
    "first_order_amount" BIGINT NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_new_leads_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "report_service_new_leads_platform_id_customer_id_key" ON "report_service_new_leads"("platform_id", "customer_id");
