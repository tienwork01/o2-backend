-- CreateIndex
CREATE INDEX "notification_service_notifications_platform_id_receiver_id__idx" ON "notification_service_notifications"("is_active", "receiver_id", "receiver_phone","created_at" DESC);

-- CreateIndex
CREATE INDEX "notification_service_notifications_platform_id_reference_co_idx" ON "notification_service_notifications"("is_active", "reference_code", "created_at" DESC);
