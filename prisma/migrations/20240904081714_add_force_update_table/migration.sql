-- CreateTable
CREATE TABLE "call_service_force_update_logs" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "is_processing" BOOLEAN NOT NULL DEFAULT false,
    "total_logs" INTEGER NOT NULL,
    "processed_logs" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "call_service_force_update_logs_pkey" PRIMARY KEY ("id")
);
