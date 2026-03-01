-- CreateEnum
CREATE TYPE "OptionType" AS ENUM ('CONTACT_CHANNEL', 'COMPANY_SOURCE', 'TIKTOKER');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('SMS', 'EMAIL', 'INTERNAL_APP');

-- AlterEnum
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_AUTOCOMPLETE_OPTIONS';

-- AlterTable
ALTER TABLE "customer_service_customers" ADD COLUMN     "company_source_id" INTEGER,
ADD COLUMN     "contact_channel_id" INTEGER,
ADD COLUMN     "ethnicity" TEXT DEFAULT 'Kinh',
ADD COLUMN     "health_insurance_number" TEXT,
ADD COLUMN     "occupation" TEXT,
ADD COLUMN     "referrer_customer_id" INTEGER,
ADD COLUMN     "tiktoker_id" INTEGER;

-- CreateTable
CREATE TABLE "customer_service_autocomplete_options" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "type" "OptionType" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_service_autocomplete_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_service_notification_preferences" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "type" "NotificationType" NOT NULL,

    CONSTRAINT "customer_service_notification_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "customer_service_autocomplete_options_name_type_key" ON "customer_service_autocomplete_options"("name", "type");

-- CreateIndex
CREATE UNIQUE INDEX "customer_service_notification_preferences_customer_id_type_key" ON "customer_service_notification_preferences"("customer_id", "type");

-- AddForeignKey
ALTER TABLE "customer_service_notification_preferences" ADD CONSTRAINT "customer_service_notification_preferences_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_service_customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_service_customers" ADD CONSTRAINT "customer_service_customers_referrer_customer_id_fkey" FOREIGN KEY ("referrer_customer_id") REFERENCES "customer_service_customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_service_customers" ADD CONSTRAINT "customer_service_customers_contact_channel_id_fkey" FOREIGN KEY ("contact_channel_id") REFERENCES "customer_service_autocomplete_options"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_service_customers" ADD CONSTRAINT "customer_service_customers_company_source_id_fkey" FOREIGN KEY ("company_source_id") REFERENCES "customer_service_autocomplete_options"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_service_customers" ADD CONSTRAINT "customer_service_customers_tiktoker_id_fkey" FOREIGN KEY ("tiktoker_id") REFERENCES "customer_service_autocomplete_options"("id") ON DELETE SET NULL ON UPDATE CASCADE;
