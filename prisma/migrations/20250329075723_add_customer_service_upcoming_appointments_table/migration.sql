/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/

-- CreateTable
CREATE TABLE "customer_service_upcoming_appointments" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "shift_id" INTEGER NOT NULL,
    "shift_start" TIME NOT NULL,
    "shift_end" TIME NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_service_upcoming_appointments_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "customer_service_followed_customers" ADD CONSTRAINT "customer_service_followed_customers_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_service_customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
