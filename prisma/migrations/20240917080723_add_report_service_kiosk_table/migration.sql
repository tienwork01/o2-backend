-- CreateTable
CREATE TABLE "report_service_kiosk_viet_new_customers" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "customer_email" TEXT,
    "customer_sex" TEXT,
    "customer_address" TEXT,
    "customer_birth" TIMESTAMP(3),
    "date" TIMESTAMP(3) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "report_service_kiosk_viet_new_customers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_kiosk_viet_exports" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "order_id" INTEGER NOT NULL,
    "order_code" TEXT NOT NULL,
    "order_paid_at" TIMESTAMP(3),
    "seller" TEXT NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "customer_address" TEXT,
    "product_code" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "lot_number" TEXT,
    "exp_date" TIMESTAMP(3),
    "price" INTEGER NOT NULL DEFAULT 0,
    "cash" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "report_service_kiosk_viet_exports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_kiosk_viet_stocks" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "stocks" JSONB NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "report_service_kiosk_viet_stocks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "report_service_kiosk_viet_stocks_product_id_key" ON "report_service_kiosk_viet_stocks"("product_id");
