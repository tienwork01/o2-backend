-- AlterTable
ALTER TABLE "clinic_service_fields" ADD COLUMN     "link_field_form_ids" INTEGER[] DEFAULT ARRAY[]::INTEGER[];

-- AlterTable
ALTER TABLE "form_service_form_responses" ALTER COLUMN "created_by_id" DROP NOT NULL,
ALTER COLUMN "created_by_name" DROP NOT NULL;