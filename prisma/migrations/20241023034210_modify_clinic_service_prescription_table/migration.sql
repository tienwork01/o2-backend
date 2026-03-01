-- AlterTable
ALTER TABLE "clinic_service_prescriptions" ALTER COLUMN "created_by_id" DROP NOT NULL,
ALTER COLUMN "created_by_name" DROP NOT NULL;
