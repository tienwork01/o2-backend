/*
  Warnings:

  - You are about to drop the column `type` on the `report_service_vip_purchase_groups` table. All the data in the column will be lost.
  - You are about to drop the `report_service_vip_service_type_commissions` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `report_type_id` to the `report_service_vip_purchase_groups` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "report_service_vip_service_type_commissions" DROP CONSTRAINT "report_service_vip_service_type_commissions_report_id_fkey";

-- DropForeignKey
ALTER TABLE "report_service_vip_service_type_commissions" DROP CONSTRAINT "report_service_vip_service_type_commissions_service_type__fkey";

-- AlterTable
ALTER TABLE "report_service_vip_purchase_groups" DROP COLUMN "type",
ADD COLUMN     "report_type_id" INTEGER NOT NULL;

-- DropTable
DROP TABLE "report_service_vip_service_type_commissions";

-- DropEnum
DROP TYPE "VIPPurchaseType";

-- AddForeignKey
ALTER TABLE "report_service_vip_service_type_commission_amounts" ADD CONSTRAINT "report_service_vip_service_type_commission_amounts_report__fkey" FOREIGN KEY ("report_id") REFERENCES "report_service_report_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_service_vip_purchase_groups" ADD CONSTRAINT "report_service_vip_purchase_groups_report_type_id_fkey" FOREIGN KEY ("report_type_id") REFERENCES "report_service_report_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
