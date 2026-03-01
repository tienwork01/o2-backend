-- AlterTable
ALTER TABLE "report_service_customer_by_staff_assignments" ADD COLUMN     "staff_title_id" INTEGER,
ADD COLUMN     "staff_title_name" INTEGER;

-- AlterTable
ALTER TABLE "report_service_medical_examination_books" ADD COLUMN     "branch_name" TEXT;
