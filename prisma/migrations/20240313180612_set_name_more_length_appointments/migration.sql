-- AlterTable
ALTER TABLE "schedule_service_appointments" ALTER COLUMN "customer_name" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "creator_name" SET DATA TYPE VARCHAR(50);

-- AlterTable
ALTER TABLE "schedule_service_schedules" ALTER COLUMN "username" SET DATA TYPE VARCHAR(50);
