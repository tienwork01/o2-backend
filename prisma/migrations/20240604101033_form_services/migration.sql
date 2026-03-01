-- CreateEnum
CREATE TYPE "FormType" AS ENUM ('MEDICAL_RECORD');

-- CreateEnum
CREATE TYPE "FieldType" AS ENUM ('TEXT', 'NUMBER', 'DATE', 'BOOLEAN', 'SELECT', 'MULTI_SELECT', 'RADIO', 'CHECKBOX', 'FILE');

-- CreateEnum
CREATE TYPE "UserType" AS ENUM ('STAFF', 'CUSTOMER');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_FORMS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_FORM';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_FORM';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_FORM';

-- CreateTable
CREATE TABLE "form_service_forms" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "index" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "type" "FormType" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "form_service_forms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_service_fields" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "form_id" INTEGER NOT NULL,
    "index" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "type" "FieldType" NOT NULL,
    "required" BOOLEAN NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "form_service_fields_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_service_field_suggestions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "field_id" INTEGER NOT NULL,
    "value" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "form_service_field_suggestions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_service_form_responses" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "form_id" INTEGER NOT NULL,
    "reference_code" TEXT NOT NULL,
    "user_type" "UserType" NOT NULL,
    "created_by_id" INTEGER NOT NULL,
    "created_by_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "form_service_form_responses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_service_field_responses" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "response_id" INTEGER NOT NULL,
    "field_id" INTEGER NOT NULL,
    "value" JSONB NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "form_service_field_responses_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "form_service_fields" ADD CONSTRAINT "form_service_fields_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "form_service_forms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_service_field_suggestions" ADD CONSTRAINT "form_service_field_suggestions_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "form_service_fields"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_service_form_responses" ADD CONSTRAINT "form_service_form_responses_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "form_service_forms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_service_field_responses" ADD CONSTRAINT "form_service_field_responses_response_id_fkey" FOREIGN KEY ("response_id") REFERENCES "form_service_form_responses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_service_field_responses" ADD CONSTRAINT "form_service_field_responses_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "form_service_fields"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
