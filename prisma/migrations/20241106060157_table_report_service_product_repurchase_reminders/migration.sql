-- CreateTable
CREATE TABLE "report_service_product_repurchase_reminders" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "branch_name" TEXT NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "order_code" TEXT NOT NULL,
    "product_id" INTEGER NOT NULL,
    "product_quantity" INTEGER NOT NULL,
    "product_name" TEXT NOT NULL,
    "used_day" DOUBLE PRECISION NOT NULL,
    "expected_day" DOUBLE PRECISION NOT NULL,
    "routine_id" INTEGER NOT NULL,
    "routine_value" TEXT NOT NULL,
    "last_purchase_date" TIMESTAMP(3) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_product_repurchase_reminders_pkey" PRIMARY KEY ("id")
);
