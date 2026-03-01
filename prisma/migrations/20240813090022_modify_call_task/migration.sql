/*
  Warnings:

  - The values [LATE_1_MONTH_HAS_MEDICINE,NEW_CUSTOMER_AFTER_2_DAYS] on the enum `CallTaskType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "CallTaskType_new" AS ENUM ('LATE_1_DAY_HAS_MEDICINE', 'LATE_1_DAY_NO_MEDICINE', 'NO_ANSWER_LATE_1_DAY_HAS_MEDICINE', 'NO_ANSWER_LATE_1_DAY_NO_MEDICINE', 'LATE_7_DAYS_HAS_MEDICINE', 'LATE_7_DAYS_NO_MEDICINE', 'NEW_CUSTOMER_AFTER_1_DAY', 'VIP_CUSTOMER_AFTER_1_DAY', 'VIP_CUSTOMER_AFTER_2_DAYS', 'LATE_1_MONTH', 'LATE_2_MONTH');
ALTER TABLE "call_service_call_tasks" ALTER COLUMN "type" TYPE "CallTaskType_new" USING ("type"::text::"CallTaskType_new");
ALTER TYPE "CallTaskType" RENAME TO "CallTaskType_old";
ALTER TYPE "CallTaskType_new" RENAME TO "CallTaskType";
DROP TYPE "CallTaskType_old";
COMMIT;

-- AlterTable
ALTER TABLE "call_service_call_tasks" ALTER COLUMN "deadline" DROP NOT NULL,
ALTER COLUMN "deadline" DROP DEFAULT,
ALTER COLUMN "creator_id" DROP NOT NULL,
ALTER COLUMN "creator_name" DROP NOT NULL;
