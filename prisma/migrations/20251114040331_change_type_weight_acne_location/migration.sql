-- AlterTable
ALTER TABLE "lead_service_acne_locations" ALTER COLUMN "weight" SET DEFAULT 1,
ALTER COLUMN "weight" SET DATA TYPE DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "lead_service_leads" ALTER COLUMN "acne_score" SET DEFAULT 0,
ALTER COLUMN "acne_score" SET DATA TYPE DOUBLE PRECISION;