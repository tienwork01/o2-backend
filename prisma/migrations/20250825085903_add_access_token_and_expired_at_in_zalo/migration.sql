-- AlterTable
ALTER TABLE "notification_service_zalo_refresh_tokens" ADD COLUMN     "access_token" TEXT,
ADD COLUMN     "expired_at" TIMESTAMP(3);