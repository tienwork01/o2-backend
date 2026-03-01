-- CreateTable
CREATE TABLE "report_service_revenue_by_orders" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "order_type" "OrderType" NOT NULL,
    "code" TEXT NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "customer_address" TEXT,
    "customer_checkup_count" INTEGER,
    "branch_name" TEXT NOT NULL,
    "warehouse_name" TEXT NOT NULL,
    "total_amount" BIGINT NOT NULL DEFAULT 0,
    "status" "OrderStatus" NOT NULL DEFAULT 'NEW',
    "product_name" TEXT[],
    "product_type_name" TEXT[],
    "sku" TEXT[],
    "unitMeasurement" TEXT[],
    "quantity" INTEGER[],
    "barcode" TEXT[],
    "lotNumber" TEXT[],
    "expDate" TEXT[],
    "sellingPrice" BIGINT[],
    "totalDiscount" BIGINT[],
    "finalSellingPrice" BIGINT[],
    "itemTotalPrice" BIGINT[],
    "creator_name" TEXT NOT NULL,
    "creator_titles" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_revenue_by_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_outpatient" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_code" TEXT NOT NULL,
    "reason" TEXT,
    "diagnosis" TEXT,
    "doctor_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_outpatient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_medical_examination_book" (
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
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_medical_examination_book_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_medicine" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_name" TEXT NOT NULL,
    "uom_name" TEXT,
    "quantity" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_address" TEXT,
    "branch_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_medicine_pkey" PRIMARY KEY ("id")
);
