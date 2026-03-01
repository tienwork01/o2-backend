-- AlterTable
ALTER TABLE "schedule_service_settings" ADD COLUMN     "shifts_count" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "schedule_service_product_service_settings" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "product_service_id" INTEGER NOT NULL,
    "required_title_ids" INTEGER[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schedule_service_product_service_settings_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "schedule_service_product_service_settings" ADD CONSTRAINT "schedule_service_product_service_settings_product_service__fkey" FOREIGN KEY ("product_service_id") REFERENCES "schedule_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
