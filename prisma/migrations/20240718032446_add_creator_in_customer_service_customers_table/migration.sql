-- AlterTable
ALTER TABLE "customer_service_customers" ADD COLUMN     "creator_id" INTEGER,
ADD COLUMN     "creator_name" TEXT,
ADD COLUMN     "creator_title_id" INTEGER;

-- AddForeignKey
ALTER TABLE "customer_service_customers" ADD CONSTRAINT "customer_service_customers_creator_title_id_fkey" FOREIGN KEY ("creator_title_id") REFERENCES "customer_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
