-- AlterTable
ALTER TABLE "report_service_contact_channels" ADD COLUMN     "go_with_old_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "go_with_new_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "referred_customer_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "visit_count" INTEGER NOT NULL DEFAULT 0;
