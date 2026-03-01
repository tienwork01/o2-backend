/*
  Warnings:

  - The values [GET_PROMOTION_ORDERS,EXPORT_TASK_LOGS] on the enum `PermissionNameType` will be removed. If these variants are still used in the database, this will fail.
  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateTable
CREATE TABLE "customer_service_refresh_tokens" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "value" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_service_refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "customer_service_refresh_tokens" ADD CONSTRAINT "customer_service_refresh_tokens_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_service_customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
