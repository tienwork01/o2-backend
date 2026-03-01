/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateTable
CREATE TABLE "customer_service_guardians" (
    "id" SERIAL NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "name" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "customer_service_guardians_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "customer_service_guardians" ADD CONSTRAINT "customer_service_guardians_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_service_customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
