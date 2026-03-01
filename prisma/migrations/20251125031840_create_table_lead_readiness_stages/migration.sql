ALTER TYPE "PermissionNameType" ADD VALUE 'GET_LEAD_READINESS_ASSESSMENTS';

-- AlterTable
ALTER TABLE "lead_service_leads" ADD COLUMN     "readiness_score" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "readiness_stage_id" INTEGER;

-- CreateTable
CREATE TABLE "lead_service_readiness_criterias" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_readiness_criterias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_service_readiness_levels" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_readiness_levels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_service_readiness_stages" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "min_score" INTEGER NOT NULL,
    "max_score" INTEGER,
    "next_action" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_readiness_stages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_service_lead_readiness_assessments" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "lead_id" INTEGER NOT NULL,
    "readiness_criteria_id" INTEGER NOT NULL,
    "readiness_level_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_lead_readiness_assessments_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "lead_service_leads" ADD CONSTRAINT "lead_service_leads_readiness_stage_id_fkey" FOREIGN KEY ("readiness_stage_id") REFERENCES "lead_service_readiness_stages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_lead_readiness_assessments" ADD CONSTRAINT "lead_service_lead_readiness_assessments_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "lead_service_leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_lead_readiness_assessments" ADD CONSTRAINT "lead_service_lead_readiness_assessments_readiness_criteria_fkey" FOREIGN KEY ("readiness_criteria_id") REFERENCES "lead_service_readiness_criterias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_lead_readiness_assessments" ADD CONSTRAINT "lead_service_lead_readiness_assessments_readiness_level_id_fkey" FOREIGN KEY ("readiness_level_id") REFERENCES "lead_service_readiness_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
