/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "CategoryType" ADD VALUE 'order_channel';

-- AlterTable
ALTER TABLE "order_service_orders" ADD COLUMN     "order_channel_id" INTEGER;

-- AddForeignKey
ALTER TABLE "order_service_orders" ADD CONSTRAINT "order_service_orders_order_channel_id_fkey" FOREIGN KEY ("order_channel_id") REFERENCES "order_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE OR REPLACE FUNCTION set_default_order_channel()
RETURNS trigger AS $$
BEGIN
  IF NEW.order_channel_id IS NULL THEN
    SELECT id INTO NEW.order_channel_id
    FROM category_service_categories
    WHERE is_default = true
      AND category_type = 'order_channel'
      AND platform_id = NEW.platform_id
    LIMIT 1;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_set_default_order_channel
BEFORE INSERT ON order_service_orders
FOR EACH ROW
EXECUTE FUNCTION set_default_order_channel();