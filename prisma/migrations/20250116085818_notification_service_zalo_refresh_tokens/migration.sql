-- CreateTable
CREATE TABLE "notification_service_zalo_refresh_tokens" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "refresh_token" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notification_service_zalo_refresh_tokens_pkey" PRIMARY KEY ("id")
);
