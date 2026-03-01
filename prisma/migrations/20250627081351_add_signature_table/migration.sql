/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateTable
CREATE TABLE "auth_service_signatures" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "certificate" BYTEA NOT NULL,
    "iv" BYTEA NOT NULL,
    "expired_at" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_service_signatures_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "auth_service_signatures" ADD CONSTRAINT "auth_service_signatures_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth_service_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
