-- CreateTable
CREATE TABLE "order_service_promotions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "order_id" INTEGER NOT NULL,
    "promotion_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_service_promotions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "order_service_promotions_order_id_promotion_id_platform_id_key" ON "order_service_promotions"("order_id", "promotion_id", "platform_id");

-- AddForeignKey
ALTER TABLE "order_service_promotions" ADD CONSTRAINT "order_service_promotions_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "order_service_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
