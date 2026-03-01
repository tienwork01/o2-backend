ALTER TYPE "CategoryType" ADD VALUE 'lead_category';
ALTER TYPE "CategoryType" ADD VALUE 'lead_acne_type';
ALTER TYPE "CategoryType" ADD VALUE 'lead_skin_type';
ALTER TYPE "CategoryType" ADD VALUE 'lead_issue_of_interest';
ALTER TYPE "CategoryType" ADD VALUE 'lead_source_page';

-- AlterTable
ALTER TABLE "lead_service_campaigns" ADD COLUMN     "code" TEXT;

-- AlterTable
ALTER TABLE "lead_service_leads" ADD COLUMN     "lead_category_id" INTEGER,
ADD COLUMN     "source_page_id" INTEGER;

-- CreateTable
CREATE TABLE "lead_service_lead_on_issue_of_interest" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "lead_id" INTEGER NOT NULL,
    "category_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_lead_on_issue_of_interest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_service_lead_on_acne_types" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "lead_id" INTEGER NOT NULL,
    "category_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_lead_on_acne_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_service_lead_on_skin_types" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "lead_id" INTEGER NOT NULL,
    "category_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_lead_on_skin_types_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "lead_service_leads" ADD CONSTRAINT "lead_service_leads_lead_category_id_fkey" FOREIGN KEY ("lead_category_id") REFERENCES "lead_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_leads" ADD CONSTRAINT "lead_service_leads_source_page_id_fkey" FOREIGN KEY ("source_page_id") REFERENCES "lead_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_lead_on_issue_of_interest" ADD CONSTRAINT "lead_service_lead_on_issue_of_interest_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "lead_service_leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_lead_on_issue_of_interest" ADD CONSTRAINT "lead_service_lead_on_issue_of_interest_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "lead_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_lead_on_acne_types" ADD CONSTRAINT "lead_service_lead_on_acne_types_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "lead_service_leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_lead_on_acne_types" ADD CONSTRAINT "lead_service_lead_on_acne_types_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "lead_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_lead_on_skin_types" ADD CONSTRAINT "lead_service_lead_on_skin_types_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "lead_service_leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_lead_on_skin_types" ADD CONSTRAINT "lead_service_lead_on_skin_types_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "lead_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
