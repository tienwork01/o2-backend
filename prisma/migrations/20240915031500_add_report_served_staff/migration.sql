-- CreateTable
CREATE TABLE "report_service_served_staffs" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "served_staff_id" INTEGER NOT NULL,
    "served_staff_name" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "title_id" INTEGER NOT NULL,
    "branch_name" TEXT NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "count_customer" INTEGER NOT NULL,
    "count_new_customer" INTEGER NOT NULL,
    "count_old_customer" INTEGER NOT NULL,
    "new_customer_average_time" TEXT NOT NULL,
    "old_customer_average_time" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_served_staffs_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "clinic_service_visit_movements" ADD CONSTRAINT "clinic_service_visit_movements_served_staff_title_id_fkey" FOREIGN KEY ("served_staff_title_id") REFERENCES "clinic_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
