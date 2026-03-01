-- CreateEnum
CREATE TYPE "ClinicFormType" AS ENUM ('MEDICAL_RECORD');

-- CreateEnum
CREATE TYPE "ClinicFieldType" AS ENUM ('TEXT', 'CHOICE_MULTI', 'CHOICE_SINGLE', 'CHOICE_RANKING', 'RATING', 'TAB', 'SELECT_MULTI', 'SELECT_SINGLE', 'CHOICE_SINGLE_TITLE');

-- CreateTable
CREATE TABLE "clinic_service_forms" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "index" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "type" "ClinicFormType" NOT NULL,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_forms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_service_fields" (
    "id" TEXT NOT NULL,
    "parent_id" TEXT,
    "platform_id" INTEGER NOT NULL,
    "form_id" INTEGER NOT NULL,
    "index" INTEGER NOT NULL,
    "title" TEXT,
    "label" TEXT NOT NULL,
    "image" TEXT,
    "type" "ClinicFieldType" NOT NULL,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_fields_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_service_form_responses" (
    "id" TEXT NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "form_id" INTEGER NOT NULL,
    "reference_code" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_form_responses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_service_field_responses" (
    "id" TEXT NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "response_id" TEXT NOT NULL,
    "field_id" TEXT NOT NULL,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_field_responses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "clinic_service_form_responses_form_id_reference_code_key" ON "clinic_service_form_responses"("form_id", "reference_code");

-- AddForeignKey
ALTER TABLE "clinic_service_fields" ADD CONSTRAINT "clinic_service_fields_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "clinic_service_forms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_form_responses" ADD CONSTRAINT "clinic_service_form_responses_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "clinic_service_forms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_field_responses" ADD CONSTRAINT "clinic_service_field_responses_response_id_fkey" FOREIGN KEY ("response_id") REFERENCES "clinic_service_form_responses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_field_responses" ADD CONSTRAINT "clinic_service_field_responses_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "clinic_service_fields"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
