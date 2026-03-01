-- CreateTable
CREATE TABLE "report_service_staff_order_commissions" (
    "id" SERIAL NOT NULL,
    "date_created_at" TIMESTAMP(3),
    "code" TEXT NOT NULL,
    "ref_code" TEXT,
    "order_type" TEXT NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "created_by_id" INTEGER,
    "created_by_name" TEXT,
    "created_by_title_name" TEXT,
    "created_by_title_id" INTEGER,
    "branch_name" TEXT,
    "sku" TEXT NOT NULL,
    "product_name" TEXT NOT NULL,
    "uom_id" INTEGER,
    "uom_name" TEXT NOT NULL DEFAULT '',
    "quantity" INTEGER NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "commission_rate" DOUBLE PRECISION,
    "commission_cash" DOUBLE PRECISION,
    "commission_received" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_staff_order_commissions_pkey" PRIMARY KEY ("id")
);
