-- DropForeignKey
ALTER TABLE "clinic_service_important_notes" DROP CONSTRAINT "clinic_service_important_notes_customer_id_fkey";

-- AlterTable
ALTER TABLE "clinic_service_reviews" ADD COLUMN     "customer_id" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "customer_name" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "customer_phone" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "product_service_id" INTEGER;
