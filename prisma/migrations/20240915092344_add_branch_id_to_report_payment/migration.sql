/*
  Warnings:

  - A unique constraint covering the columns `[platform_id,date,branch_id]` on the table `report_service_revenue_by_payments` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `branch_id` to the `report_service_revenue_by_payments` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "report_service_revenue_by_payments_platform_id_date_key";

-- AlterTable
ALTER TABLE "report_service_revenue_by_payments" ADD COLUMN     "branch_id" INTEGER NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "report_service_revenue_by_payments_platform_id_date_branch__key" ON "report_service_revenue_by_payments"("platform_id", "date", "branch_id");

-- AddForeignKey
ALTER TABLE "report_service_revenue_by_payments" ADD CONSTRAINT "report_service_revenue_by_payments_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "report_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
