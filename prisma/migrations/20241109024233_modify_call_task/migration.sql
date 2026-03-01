/*
  Warnings:

  - The values [VIP_CUSTOMER_AFTER_1_DAY,LATE_1_MONTH,LATE_2_MONTH] on the enum `CallTaskType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "CallTaskType_new" AS ENUM ('LATE_1_DAY_HAS_MEDICINE', 'LATE_1_DAY_NO_MEDICINE', 'NO_ANSWER_LATE_1_DAY_HAS_MEDICINE', 'NO_ANSWER_LATE_1_DAY_NO_MEDICINE', 'LATE_7_DAYS_HAS_MEDICINE', 'LATE_7_DAYS_NO_MEDICINE', 'NEW_CUSTOMER_AFTER_1_DAY', 'VIP_CUSTOMER_AFTER_2_DAYS', 'SUPPORT', 'FEEDBACK_PROCESSING', 'LATE_14_DAYS_HAS_MEDICINE', 'LATE_14_DAYS_NO_MEDICINE', 'LATE_1_MONTH_HAS_MEDICINE', 'LATE_1_MONTH_NO_MEDICINE', 'LATE_2_MONTHS_HAS_MEDICINE', 'LATE_2_MONTHS_NO_MEDICINE', 'LATE_1_DAY');
ALTER TABLE "call_service_call_tasks" ALTER COLUMN "type" TYPE "CallTaskType_new" USING ("type"::text::"CallTaskType_new");
ALTER TYPE "CallTaskType" RENAME TO "CallTaskType_old";
ALTER TYPE "CallTaskType_new" RENAME TO "CallTaskType";
DROP TYPE "CallTaskType_old";
COMMIT;

-- AlterTable
ALTER TABLE "call_service_call_tasks" ADD COLUMN     "appointment_date" TIMESTAMP(3),
ADD COLUMN     "recent_checkup_date" TIMESTAMP(3),
ADD COLUMN     "vip_service_used_times" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "clinic_service_follow_up_appointments" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "visit_id" INTEGER NOT NULL,
    "visit_date" TIMESTAMP(3) NOT NULL,
    "appointment_date" TIMESTAMP(3) NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_follow_up_appointments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "clinic_service_follow_up_appointments_customer_id_appointme_idx" ON "clinic_service_follow_up_appointments"("customer_id", "appointment_date");
