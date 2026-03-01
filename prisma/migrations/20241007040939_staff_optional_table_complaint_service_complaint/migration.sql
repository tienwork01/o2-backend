-- DropForeignKey
ALTER TABLE "complaint_service_complaints" DROP CONSTRAINT "complaint_service_complaints_staff_title_id_fkey";

-- AlterTable
ALTER TABLE "complaint_service_complaints" ALTER COLUMN "staff_id" DROP NOT NULL,
ALTER COLUMN "staff_name" DROP NOT NULL,
ALTER COLUMN "staff_title_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "complaint_service_complaints" ADD CONSTRAINT "complaint_service_complaints_staff_title_id_fkey" FOREIGN KEY ("staff_title_id") REFERENCES "complaint_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
