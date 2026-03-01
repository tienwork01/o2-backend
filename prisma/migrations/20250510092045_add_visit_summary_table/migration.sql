-- CreateTable
CREATE TABLE "clinic_service_visit_summary" (
    "visit_id" INTEGER NOT NULL,
    "customer_id" INTEGER,
    "customer_name" TEXT,
    "customer_phone" TEXT,
    "doctor_id" INTEGER,
    "doctor_name" TEXT,
    "visit_count" INTEGER,
    "cashier_id" INTEGER,
    "cashier_name" TEXT,
    "branch_id" INTEGER,
    "branch_name" TEXT,
    "prescription_items" TEXT[],
    "clinical_progresses" TEXT[],
    "clinical_stages" TEXT[],
    "nurses" JSONB,
    "staff_assignments" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3)
);

-- CreateIndex
CREATE UNIQUE INDEX "clinic_service_visit_summary_visit_id_key" ON "clinic_service_visit_summary"("visit_id");

-- CreateIndex
CREATE INDEX "clinic_service_visit_summary_created_at_idx" ON "clinic_service_visit_summary"("created_at");

-- CreateIndex
CREATE INDEX "clinic_service_visit_summary_customer_id_idx" ON "clinic_service_visit_summary"("customer_id");

-- CreateIndex
CREATE INDEX "clinic_service_visit_summary_customer_phone_idx" ON "clinic_service_visit_summary"("customer_phone");

-- CreateIndex
CREATE INDEX "clinic_service_visit_summary_customer_name_idx" ON "clinic_service_visit_summary"("customer_name");

-- CreateIndex
CREATE INDEX "clinic_service_visit_summary_clinical_progresses_idx" ON "clinic_service_visit_summary" USING GIN ("clinical_progresses");

-- CreateIndex
CREATE INDEX "clinic_service_visit_summary_clinical_stages_idx" ON "clinic_service_visit_summary" USING GIN ("clinical_stages");

-- CreateIndex
CREATE INDEX "clinic_service_visit_summary_nurses_idx" ON "clinic_service_visit_summary" USING GIN ("nurses" jsonb_path_ops);

-- CreateIndex
CREATE INDEX "clinic_service_visit_summary_staff_assignments_idx" ON "clinic_service_visit_summary" USING GIN ("staff_assignments" jsonb_path_ops);

