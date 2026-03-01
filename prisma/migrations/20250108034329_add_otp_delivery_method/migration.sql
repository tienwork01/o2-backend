-- CreateEnum
CREATE TYPE "OtpDeliveryMethod" AS ENUM ('SMS', 'EMAIL', 'ZALO');

-- AlterTable
ALTER TABLE "customer_service_customers" ADD COLUMN     "otp_delivery_method" "OtpDeliveryMethod";
