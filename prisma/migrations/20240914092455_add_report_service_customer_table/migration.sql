/*
  Warnings:

  - You are about to drop the column `created_at` on the `report_service_arrivals` table. All the data in the column will be lost.
  - You are about to drop the column `is_active` on the `report_service_arrivals` table. All the data in the column will be lost.
  - You are about to drop the column `updated_at` on the `report_service_arrivals` table. All the data in the column will be lost.
  - You are about to drop the `report_service_medical_examination_book` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `report_service_medicine` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `report_service_outpatient` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterTable
ALTER TABLE "report_service_arrivals" DROP COLUMN "created_at",
DROP COLUMN "is_active",
DROP COLUMN "updated_at";

-- AlterTable
ALTER TABLE "report_service_revenue_by_orders" ADD COLUMN     "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- DropTable
DROP TABLE "report_service_medical_examination_book";

-- DropTable
DROP TABLE "report_service_medicine";

-- DropTable
DROP TABLE "report_service_outpatient";

-- CreateTable
CREATE TABLE "report_service_outpatients" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_code" TEXT NOT NULL,
    "reason" TEXT,
    "diagnosis" TEXT,
    "doctor_name" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_outpatients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_medical_examination_books" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "index" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "male" INTEGER,
    "female" INTEGER,
    "health_id" TEXT,
    "address" TEXT,
    "occupation" TEXT,
    "ethnicity" TEXT,
    "symptom" TEXT,
    "diagnosis" TEXT,
    "prescription_items" JSONB NOT NULL,
    "doctor_name" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_medical_examination_books_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_medicines" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_name" TEXT NOT NULL,
    "uom_name" TEXT,
    "quantity" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_address" TEXT,
    "branch_id" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_medicines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_new_customers" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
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
    "first_order_date" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_new_customers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_new_referred_customers" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "first_branch_name" TEXT,
    "first_doctor" TEXT,
    "accumulated_point" INTEGER NOT NULL DEFAULT 0,
    "company_source" TEXT,
    "visit_count" INTEGER NOT NULL DEFAULT 0,
    "first_order_date" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "first_order_discount" INTEGER NOT NULL DEFAULT 0,
    "first_order_amount" INTEGER NOT NULL DEFAULT 0,
    "referrer_customer_id" INTEGER,
    "referrer_customer_name" TEXT,
    "referrer_customer_phone" TEXT,
    "referrer_customer_visit_count" INTEGER DEFAULT 0,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_new_referred_customers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_customers_by_channels" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "contact_channel_name" TEXT NOT NULL,
    "customer_count" INTEGER NOT NULL DEFAULT 0,
    "customer_with_order_count" INTEGER NOT NULL DEFAULT 0,
    "order_total_amount" BIGINT NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_customers_by_channels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_appointments" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "branch_name" TEXT NOT NULL,
    "arrived_amount" INTEGER NOT NULL DEFAULT 0,
    "not_due_yet_amount" INTEGER NOT NULL DEFAULT 0,
    "late_amount" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_appointments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "report_service_new_customers_platform_id_phone_key" ON "report_service_new_customers"("platform_id", "phone");

-- CreateIndex
CREATE UNIQUE INDEX "report_service_new_referred_customers_platform_id_phone_key" ON "report_service_new_referred_customers"("platform_id", "phone");

-- CreateIndex
CREATE UNIQUE INDEX "report_service_appointments_branch_name_date_key" ON "report_service_appointments"("branch_name", "date");
