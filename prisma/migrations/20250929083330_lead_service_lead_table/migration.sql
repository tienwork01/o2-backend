-- CreateTable
CREATE TABLE "lead_service_leads" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "index" INTEGER NOT NULL DEFAULT 1,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "contact_channel_id" INTEGER,
    "contact_channel_name" TEXT,
    "company_source_id" INTEGER,
    "company_source_name" TEXT,
    "channel" "CampaignChannel",
    "staff_assignment_id" INTEGER,
    "staff_assignment_name" TEXT,
    "type_id" INTEGER,
    "campaign_id" INTEGER,
    "facebook" TEXT,
    "zalo" TEXT,
    "note" TEXT,
    "status_id" INTEGER NOT NULL,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "follow_up_at" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_leads_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "lead_service_leads" ADD CONSTRAINT "lead_service_leads_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "lead_service_statuses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_leads" ADD CONSTRAINT "lead_service_leads_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "lead_service_lead_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_leads" ADD CONSTRAINT "lead_service_leads_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "lead_service_campaigns"("id") ON DELETE SET NULL ON UPDATE CASCADE;