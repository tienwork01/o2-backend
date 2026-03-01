-- CreateTable: notification_service_zalo_accounts
CREATE TABLE "notification_service_zalo_accounts" (
                                                      "id" SERIAL NOT NULL,
                                                      "platform_id" INTEGER NOT NULL,
                                                      "oa_name" TEXT NOT NULL,
                                                      "app_id" TEXT NOT NULL,
                                                      "app_secret" TEXT NOT NULL,
                                                      "is_active" BOOLEAN NOT NULL DEFAULT true,
                                                      "created_at" TIMESTAMP(3) NOT NULL DEFAULT NOW(),
                                                      "updated_at" TIMESTAMP(3) NOT NULL,
                                                      CONSTRAINT "notification_service_zalo_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable: notification_service_template_params
CREATE TABLE "notification_service_template_params" (
                                                        "id" SERIAL NOT NULL,
                                                        "platform_id" INTEGER NOT NULL,
                                                        "template_id" INTEGER NOT NULL,
                                                        "internal_key" TEXT NOT NULL,
                                                        "external_key" TEXT NOT NULL,
                                                        "is_active" BOOLEAN NOT NULL DEFAULT true,
                                                        "created_at" TIMESTAMP(3) NOT NULL DEFAULT NOW(),
                                                        "updated_at" TIMESTAMP(3) NOT NULL,
                                                        CONSTRAINT "notification_service_template_params_pkey" PRIMARY KEY ("id")
);

-- AddColumn: zalo_oa_id to notification_service_notification_templates
ALTER TABLE "notification_service_notification_templates"
    ADD COLUMN "zalo_oa_id" INTEGER;

-- AddForeignKey: template_params -> templates
ALTER TABLE "notification_service_template_params"
    ADD CONSTRAINT "notification_service_template_params_template_id_fkey"
        FOREIGN KEY ("template_id")
            REFERENCES "notification_service_notification_templates"("id")
            ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey: templates.zalo_oa_id -> zalo_accounts.id
ALTER TABLE "notification_service_notification_templates"
    ADD CONSTRAINT "notification_service_notification_templates_zalo_oa_id_fkey"
        FOREIGN KEY ("zalo_oa_id")
            REFERENCES "notification_service_zalo_accounts"("id")
            ON DELETE RESTRICT ON UPDATE CASCADE;