/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "PromotionType" ADD VALUE 'CONVERTED_FROM_LOYALTY_POINTS';

DROP INDEX "order_service_promotions_order_id_promotion_id_platform_id_key";
