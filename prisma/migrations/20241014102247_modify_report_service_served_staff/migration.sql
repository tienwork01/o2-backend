-- AlterTable
ALTER TABLE "report_service_served_staffs" ADD COLUMN     "count_customer_success" INTEGER DEFAULT 0,
ALTER COLUMN "title" DROP NOT NULL,
ALTER COLUMN "title_id" DROP NOT NULL;
