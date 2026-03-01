
ALTER TABLE "clinic_service_form_responses" ADD COLUMN     "customer_id" INTEGER,
ALTER COLUMN "reference_code" DROP NOT NULL;