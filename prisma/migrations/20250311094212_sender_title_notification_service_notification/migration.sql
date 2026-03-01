/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/

-- AlterTable
ALTER TABLE "notification_service_notifications" ADD COLUMN     "sender_title_id" INTEGER;

-- CreateTable
CREATE TABLE "notification_service_categories" (
    "id" INTEGER NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "address" TEXT,
    "color" VARCHAR(100),
    "category_type" "CategoryType" NOT NULL,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_service_categories_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "notification_service_notifications" ADD CONSTRAINT "notification_service_notifications_sender_title_id_fkey" FOREIGN KEY ("sender_title_id") REFERENCES "notification_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
