ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_INTEGRATED_DISEASES';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_INTEGRATED_DISEASES';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_INTEGRATED_DISEASE';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_INTEGRATED_DISEASE';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_INTEGRATED_DISEASES';

-- CreateTable
CREATE TABLE "integration_service_diseases" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "chapter_code" TEXT,
    "chapter_name_en" TEXT,
    "chapter_name_vi" TEXT,
    "main_group_code" TEXT,
    "main_group_name_en" TEXT,
    "main_group_name_vi" TEXT,
    "sub_group_1_code" TEXT,
    "sub_group_1_name_en" TEXT,
    "sub_group_1_name_vi" TEXT,
    "sub_group_2_code" TEXT,
    "sub_group_2_name_en" TEXT,
    "sub_group_2_name_vi" TEXT,
    "type_code" TEXT,
    "type_name_en" TEXT,
    "type_name_vi" TEXT,
    "disease_code" TEXT NOT NULL,
    "disease_code_plain" TEXT NOT NULL,
    "disease_name_en" TEXT,
    "disease_name_vi" TEXT,
    "diagnosis" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_service_diseases_pkey" PRIMARY KEY ("id")
);
