-- CreateEnum
CREATE TYPE "OrderType" AS ENUM ('SO', 'SOR');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_ORDERS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_ORDER';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_ORDER';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_ORDER';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_ORDERS';

-- CreateTable
CREATE TABLE "order_service_categories" (
    "id" INTEGER NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "address" TEXT,
    "color" VARCHAR(20),
    "category_type" "CategoryType" NOT NULL,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_service_orders" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "order_type" "OrderType" NOT NULL,
    "code" TEXT NOT NULL,
    "reference_code" TEXT NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "customer_email" TEXT,
    "province" TEXT,
    "district" TEXT,
    "ward" TEXT,
    "address" TEXT,
    "company_name" TEXT,
    "tax_code" TEXT,
    "company_address" TEXT,
    "company_email" TEXT,
    "branch_id" INTEGER NOT NULL,
    "warehouse_id" INTEGER NOT NULL,
    "total_amount" INTEGER NOT NULL DEFAULT 0,
    "status" INTEGER NOT NULL,
    "cashier_id" INTEGER NOT NULL,
    "cashier_name" TEXT NOT NULL,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_service_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_service_items" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "order_id" INTEGER NOT NULL,
    "item_line_id" INTEGER NOT NULL,
    "product_id" TEXT NOT NULL,
    "product_name" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "uom_id" INTEGER NOT NULL,
    "price_id" INTEGER NOT NULL,
    "original_price" INTEGER NOT NULL DEFAULT 0,
    "selling_price" INTEGER NOT NULL DEFAULT 0,
    "discount_rate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "discount_amount" INTEGER NOT NULL DEFAULT 0,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "returned_quantity" INTEGER NOT NULL DEFAULT 0,
    "morning_usage" INTEGER NOT NULL,
    "lunch_usage" INTEGER NOT NULL,
    "afternoon_usage" INTEGER NOT NULL,
    "dinner_usage" INTEGER NOT NULL,
    "note" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_service_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_service_payments" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "order_id" INTEGER NOT NULL,
    "payment_method_id" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL DEFAULT 0,
    "reference_code" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_service_payments_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "order_service_orders" ADD CONSTRAINT "order_service_orders_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "order_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_service_orders" ADD CONSTRAINT "order_service_orders_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "order_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_service_items" ADD CONSTRAINT "order_service_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "order_service_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_service_items" ADD CONSTRAINT "order_service_items_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "order_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_service_payments" ADD CONSTRAINT "order_service_payments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "order_service_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_service_payments" ADD CONSTRAINT "order_service_payments_payment_method_id_fkey" FOREIGN KEY ("payment_method_id") REFERENCES "order_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
