-- AlterTable
ALTER TABLE "schedule_service_appointment_participants" ALTER COLUMN "staff_name" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "staff_avatar_url" DROP NOT NULL,
ALTER COLUMN "staff_avatar_url" DROP DEFAULT;

-- AlterTable
ALTER TABLE "schedule_service_appointments" ALTER COLUMN "customer_avatar_url" DROP NOT NULL,
ALTER COLUMN "customer_avatar_url" DROP DEFAULT,
ALTER COLUMN "reference_id" DROP NOT NULL,
ALTER COLUMN "reference_id" DROP DEFAULT,
ALTER COLUMN "creator_avatar_url" DROP NOT NULL,
ALTER COLUMN "creator_avatar_url" DROP DEFAULT;
