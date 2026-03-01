
-- CreateTable
CREATE TABLE "integration_service_electronic_invoice_error_logs" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "invoice_id" INTEGER NOT NULL,
    "ref_id" TEXT,
    "order_id" INTEGER,
    "order_code" TEXT,
    "request_data" JSONB,
    "response_data" JSONB,
    "error_message" TEXT[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_service_electronic_invoice_error_logs_pkey" PRIMARY KEY ("id")
);
