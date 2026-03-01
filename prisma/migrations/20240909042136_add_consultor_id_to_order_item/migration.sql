-- DropForeignKey
ALTER TABLE "complaint_service_complaints" DROP CONSTRAINT "complaint_service_complaints_contact_source_id_fkey";

-- DropForeignKey
ALTER TABLE "complaint_service_complaints" DROP CONSTRAINT "complaint_service_complaints_creator_title_id_fkey";

-- DropForeignKey
ALTER TABLE "complaint_service_complaints" DROP CONSTRAINT "complaint_service_complaints_department_id_fkey";

-- DropForeignKey
ALTER TABLE "complaint_service_complaints" DROP CONSTRAINT "complaint_service_complaints_level_id_fkey";

-- DropForeignKey
ALTER TABLE "complaint_service_complaints" DROP CONSTRAINT "complaint_service_complaints_status_id_fkey";

-- DropForeignKey
ALTER TABLE "complaint_service_complaints" DROP CONSTRAINT "complaint_service_complaints_title_id_fkey";

-- AlterTable
ALTER TABLE "complaint_service_complaints" ALTER COLUMN "title_id" DROP NOT NULL,
ALTER COLUMN "level_id" DROP NOT NULL,
ALTER COLUMN "status_id" DROP NOT NULL,
ALTER COLUMN "contact_source_id" DROP NOT NULL,
ALTER COLUMN "department_id" DROP NOT NULL,
ALTER COLUMN "creator_id" DROP NOT NULL,
ALTER COLUMN "creator_name" DROP NOT NULL,
ALTER COLUMN "creator_title_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "order_service_items" ADD COLUMN     "consultor_id" INTEGER;

-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "complaint_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_creator_title_id_fkey" FOREIGN KEY ("creator_title_id") REFERENCES "complaint_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "complaint_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "complaint_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "complaint_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_contact_source_id_fkey" FOREIGN KEY ("contact_source_id") REFERENCES "complaint_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
