-- AlterTable
ALTER TABLE "auth_service_users" ADD COLUMN     "max_customer_per_hour" INTEGER,
ADD COLUMN     "max_customer_per_slot" INTEGER;