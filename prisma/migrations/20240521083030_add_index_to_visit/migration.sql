-- AlterTable
ALTER TABLE "clinic_service_visits" ADD COLUMN     "index" INTEGER NOT NULL DEFAULT 0;
-- AlterTable
ALTER TABLE "clinic_service_queue_types" ALTER COLUMN "show_product_service" SET DEFAULT false;
