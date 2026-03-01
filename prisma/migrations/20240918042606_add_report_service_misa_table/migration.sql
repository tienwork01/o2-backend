/*
  Warnings:

  - Added the required column `branch_id` to the `report_service_kiosk_viet_exports` table without a default value. This is not possible if the table is not empty.
  - Added the required column `branch_id` to the `report_service_kiosk_viet_new_customers` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "report_service_kiosk_viet_exports" ADD COLUMN     "branch_id" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "report_service_kiosk_viet_new_customers" ADD COLUMN     "branch_id" INTEGER NOT NULL;

-- CreateTable
CREATE TABLE "report_service_misa" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "order_id" INTEGER NOT NULL,
    "order_code" TEXT NOT NULL,
    "order_paid_at" TIMESTAMP(3),
    "branch_id" INTEGER NOT NULL,
    "warehouse_code" TEXT NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "customer_address" TEXT,
    "product_code" TEXT NOT NULL,
    "product_name" TEXT NOT NULL,
    "unit_measurement" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "lot_number" TEXT,
    "exp_date" TIMESTAMP(3),
    "price" INTEGER NOT NULL DEFAULT 0,
    "amount" INTEGER NOT NULL DEFAULT 0,
    "vat_rate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "vat_amount" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "report_service_misa_pkey" PRIMARY KEY ("id")
);
