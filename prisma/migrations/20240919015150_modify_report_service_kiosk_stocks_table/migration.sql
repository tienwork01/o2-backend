/*
  Warnings:

  - Changed the type of `total_amount` on the `report_service_kiosk_viet_stocks` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE "report_service_kiosk_viet_stocks" DROP COLUMN "total_amount",
ADD COLUMN     "total_amount" JSONB NOT NULL;
