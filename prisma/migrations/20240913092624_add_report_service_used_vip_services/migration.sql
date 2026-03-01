-- CreateTable
CREATE TABLE "report_service_used_vip_services" (
    "id" SERIAL NOT NULL,
    "service_name" TEXT NOT NULL,
    "service_used_quantity" INTEGER NOT NULL,
    "served_staff_name" TEXT NOT NULL,
    "nearest_date" TIMESTAMP(3) NOT NULL,
    "payment_date" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3) NULL,
    "appointment_date" TIMESTAMP(3) NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_used_vip_services_pkey" PRIMARY KEY ("id")
);
