-- CreateEnum
CREATE TYPE "CallTaskType" AS ENUM ('LATE_1_DAY_HAS_MEDICINE', 'LATE_7_DAYS_HAS_MEDICINE', 'LATE_1_MONTH_HAS_MEDICINE', 'NEW_CUSTOMER_AFTER_1_DAY', 'NEW_CUSTOMER_AFTER_2_DAYS', 'VIP_CUSTOMER_AFTER_1_DAYS', 'VIP_CUSTOMER_AFTER_2_DAYS');

-- DropForeignKey
ALTER TABLE "call_service_call_tasks" DROP CONSTRAINT "call_service_call_tasks_branch_id_fkey";

-- AlterTable
ALTER TABLE "call_service_call_tasks" ADD COLUMN     "type" "CallTaskType",
ALTER COLUMN "customer_id" DROP NOT NULL,
ALTER COLUMN "customer_name" DROP NOT NULL,
ALTER COLUMN "branch_id" DROP NOT NULL,
ALTER COLUMN "pic_id" DROP NOT NULL,
ALTER COLUMN "pic_name" DROP NOT NULL,
ALTER COLUMN "deadline" SET DEFAULT CURRENT_TIMESTAMP;

-- AddForeignKey
ALTER TABLE "call_service_call_tasks" ADD CONSTRAINT "call_service_call_tasks_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "call_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
