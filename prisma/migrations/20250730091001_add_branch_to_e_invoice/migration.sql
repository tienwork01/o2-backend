-- AlterTable
ALTER TABLE "integration_service_electronic_invoices" DROP COLUMN "nv_date_computer",
ADD COLUMN     "branch_id" INTEGER,
ADD COLUMN     "branch_name" TEXT,
ADD COLUMN     "inv_date_computer" TIMESTAMP(3);
