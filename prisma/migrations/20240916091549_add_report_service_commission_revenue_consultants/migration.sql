-- CreateEnum
CREATE TYPE "ReportCommissionConsultantType" AS ENUM ('NURSE', 'SALE');

-- AlterTable
ALTER TABLE "report_service_vip_service_units" ALTER COLUMN "min_price_after_discount" DROP NOT NULL,
ALTER COLUMN "max_price_after_discount" DROP NOT NULL,
ALTER COLUMN "unit" SET DATA TYPE DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "report_service_commission_revenue_consultants" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "type" "ReportCommissionConsultantType" NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "order_code" TEXT NOT NULL,
    "payment_date" TIMESTAMP(3) NOT NULL,
    "consultor_id" INTEGER NOT NULL,
    "consultor_name" TEXT NOT NULL,
    "product_id" INTEGER NOT NULL,
    "product_name" TEXT NOT NULL,
    "price_after_discount" INTEGER NOT NULL,
    "commission_rate" DOUBLE PRECISION NOT NULL,
    "commission_cash" INTEGER NOT NULL,
    "product_quantity" INTEGER NOT NULL,
    "is_commission" BOOLEAN NOT NULL,
    "unit_commission" DOUBLE PRECISION NOT NULL,
    "total_unit_commission" DOUBLE PRECISION NOT NULL,
    "commission_amount" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_commission_revenue_consultants_pkey" PRIMARY KEY ("id")
);
