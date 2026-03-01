-- CreateTable
CREATE TABLE "report_service_customer_by_staff_assignments" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "staff_id" INTEGER NOT NULL,
    "staff_name" TEXT NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "branch_name" TEXT NOT NULL,
    "count_order" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_customer_by_staff_assignments_pkey" PRIMARY KEY ("id")
);
