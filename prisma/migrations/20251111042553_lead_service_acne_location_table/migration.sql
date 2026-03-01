ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_ACNE_LOCATION_SETTINGS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_ACNE_LOCATIONS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_ACNE_LOCATION';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_ACNE_LOCATION';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_ACNE_LOCATION';
ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_LESION_SETTINGS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_LESIONS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_LESION';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_LESION';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_LESION';
ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_ACNE_LEVEL_SETTINGS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_ACNE_LEVELS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_ACNE_LEVEL';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_ACNE_LEVEL';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_ACNE_LEVEL';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_ACNE_ASSESSMENTS';

-- AlterTable
ALTER TABLE "lead_service_leads" ADD COLUMN     "acne_level_id" INTEGER,
ADD COLUMN     "acne_score" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "lead_service_acne_locations" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "weight" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_acne_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_service_lesions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "score" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_lesions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_service_acne_levels" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "min_score" INTEGER NOT NULL DEFAULT 1,
    "max_score" INTEGER,
    "description" TEXT,
    "color" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_acne_levels_pkey" PRIMARY KEY ("id")
);


-- CreateTable
CREATE TABLE "lead_service_lead_acne_assessments" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "lead_id" INTEGER NOT NULL,
    "acne_location_id" INTEGER NOT NULL,
    "lesion_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_lead_acne_assessments_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "lead_service_leads" ADD CONSTRAINT "lead_service_leads_acne_level_id_fkey" FOREIGN KEY ("acne_level_id") REFERENCES "lead_service_acne_levels"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_lead_acne_assessments" ADD CONSTRAINT "lead_service_lead_acne_assessments_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "lead_service_leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_lead_acne_assessments" ADD CONSTRAINT "lead_service_lead_acne_assessments_acne_location_id_fkey" FOREIGN KEY ("acne_location_id") REFERENCES "lead_service_acne_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_service_lead_acne_assessments" ADD CONSTRAINT "lead_service_lead_acne_assessments_lesion_id_fkey" FOREIGN KEY ("lesion_id") REFERENCES "lead_service_lesions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;