/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "CustomerLoyaltyPointTransactionType" ADD VALUE 'converted_to_voucher';

-- AlterTable
ALTER TABLE "customer_service_loyalty_point_transactions" ADD COLUMN     "voucher_code" TEXT,
ADD COLUMN     "voucher_id" INTEGER,
ALTER COLUMN "order_id" DROP NOT NULL,
ALTER COLUMN "order_code" DROP NOT NULL;
