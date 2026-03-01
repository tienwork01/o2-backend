-- CreateEnum
CREATE TYPE "ComplaintType" AS ENUM ('COMPLAINT', 'SUPPORT');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CategoryType" ADD VALUE 'complaint_title';
ALTER TYPE "CategoryType" ADD VALUE 'complaint_topic';
ALTER TYPE "CategoryType" ADD VALUE 'complaint_level';
ALTER TYPE "CategoryType" ADD VALUE 'complaint_status';
ALTER TYPE "CategoryType" ADD VALUE 'complaint_contact_source';

-- CreateTable
CREATE TABLE "complaint_service_complaints" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "type" "ComplaintType" NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "title_id" INTEGER NOT NULL,
    "level_id" INTEGER NOT NULL,
    "status_id" INTEGER NOT NULL,
    "contact_source_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "department_id" INTEGER NOT NULL,
    "staff_id" INTEGER NOT NULL,
    "staff_name" TEXT NOT NULL,
    "staff_title_id" INTEGER NOT NULL,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "creator_title_id" INTEGER NOT NULL,
    "solution" TEXT,
    "issue" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "complaint_service_complaints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "complaint_service_images" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "complaint_id" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "complaint_service_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "complaint_service_categories" (
    "id" INTEGER NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "address" TEXT,
    "color" VARCHAR(20),
    "category_type" "CategoryType" NOT NULL,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "complaint_service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "complaint_service_topics" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "complaint_id" INTEGER NOT NULL,
    "topic_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "complaint_service_topics_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "complaint_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_staff_title_id_fkey" FOREIGN KEY ("staff_title_id") REFERENCES "complaint_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_creator_title_id_fkey" FOREIGN KEY ("creator_title_id") REFERENCES "complaint_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "complaint_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "complaint_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "complaint_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_contact_source_id_fkey" FOREIGN KEY ("contact_source_id") REFERENCES "complaint_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_service_images" ADD CONSTRAINT "complaint_service_images_complaint_id_fkey" FOREIGN KEY ("complaint_id") REFERENCES "complaint_service_complaints"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_service_topics" ADD CONSTRAINT "complaint_service_topics_complaint_id_fkey" FOREIGN KEY ("complaint_id") REFERENCES "complaint_service_complaints"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_service_topics" ADD CONSTRAINT "complaint_service_topics_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "complaint_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
