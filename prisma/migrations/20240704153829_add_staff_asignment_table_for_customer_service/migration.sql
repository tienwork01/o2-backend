-- CreateTable
CREATE TABLE "customer_service_staff_assignments" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "staff_id" INTEGER NOT NULL,
    "staff_name" TEXT NOT NULL,
    "staff_phone" TEXT NOT NULL,
    "staff_title_id" INTEGER,
    "customer_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_service_staff_assignments_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "customer_service_staff_assignments" ADD CONSTRAINT "customer_service_staff_assignments_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_service_customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_service_staff_assignments" ADD CONSTRAINT "customer_service_staff_assignments_staff_title_id_fkey" FOREIGN KEY ("staff_title_id") REFERENCES "customer_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
