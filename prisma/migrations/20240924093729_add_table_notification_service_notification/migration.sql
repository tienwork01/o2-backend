-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('SMS', 'EMAIL', 'MOBILE');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('SENT', 'PENDING', 'FAILED');

-- CreateEnum
CREATE TYPE "NotificationSenderType" AS ENUM ('USER', 'SYSTEM');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_NOTIFICATION';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_NOTIFICATION';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_NOTIFICATION';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_NOTIFICATIONS';

-- AlterTable
ALTER TABLE "event_tracker_service_problem_events" ALTER COLUMN "platform_id" DROP NOT NULL;

-- CreateTable
CREATE TABLE "notification_service_notification_templates" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "message" TEXT NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notification_service_notification_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_service_notifications" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "reference_code" TEXT,
    "receiver_id" INTEGER NOT NULL,
    "receiver_name" TEXT NOT NULL,
    "receiver_phone" TEXT NOT NULL,
    "receiver_email" TEXT,
    "templateId" INTEGER NOT NULL,
    "message" TEXT NOT NULL,
    "status" "NotificationStatus" NOT NULL,
    "senderType" "NotificationSenderType" NOT NULL,
    "sender_id" INTEGER,
    "sender_name" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notification_service_notifications_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "notification_service_notifications" ADD CONSTRAINT "notification_service_notifications_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "notification_service_notification_templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
