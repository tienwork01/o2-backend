-- CreateEnum
CREATE TYPE "FileType" AS ENUM ('IMAGE', 'FILE', 'VIDEO');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_MESSAGE';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_MESSAGE';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_MESSAGE';

-- CreateTable
CREATE TABLE "complaint_service_messages" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "complaint_id" INTEGER NOT NULL,
    "sender_id" INTEGER NOT NULL,
    "sender_name" TEXT NOT NULL,
    "sender_avatar_url" TEXT,
    "sender_title_id" INTEGER NOT NULL,
    "message" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "complaint_service_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "complaint_service_message_files" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "message_id" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "type" "FileType" NOT NULL,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "complaint_service_message_files_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "complaint_service_messages" ADD CONSTRAINT "complaint_service_messages_sender_title_id_fkey" FOREIGN KEY ("sender_title_id") REFERENCES "complaint_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_service_message_files" ADD CONSTRAINT "complaint_service_message_files_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "complaint_service_messages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
