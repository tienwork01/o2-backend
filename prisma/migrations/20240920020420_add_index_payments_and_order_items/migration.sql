-- CreateIndex
CREATE INDEX "order_service_items_product_id_idx" ON "order_service_items"("product_id");

-- CreateIndex
CREATE INDEX "order_service_payments_order_id_idx" ON "order_service_payments"("order_id");
