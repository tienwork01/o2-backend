-- AlterTable
ALTER TABLE "customer_service_customers" ADD COLUMN     "identification_number" TEXT;

-- CreateTable
CREATE TABLE "customer_service_images" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "customer_service_images_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "customer_service_images" ADD CONSTRAINT "customer_service_images_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_service_customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
