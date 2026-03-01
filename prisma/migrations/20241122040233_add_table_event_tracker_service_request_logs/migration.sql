-- CreateTable
CREATE TABLE "event_tracker_service_request_logs" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL DEFAULT 0,
    "user_id" INTEGER,
    "user_name" TEXT,
    "method" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "ip" TEXT NOT NULL,
    "body" JSONB,
    "query" JSONB,
    "params" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_tracker_service_request_logs_pkey" PRIMARY KEY ("id")
);
