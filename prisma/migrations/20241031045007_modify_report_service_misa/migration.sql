/*
  Warnings:

  - You are about to drop the column `amount` on the `report_service_misa` table. All the data in the column will be lost.
  - You are about to drop the column `exp_date` on the `report_service_misa` table. All the data in the column will be lost.
  - You are about to drop the column `lot_number` on the `report_service_misa` table. All the data in the column will be lost.
  - You are about to drop the column `price` on the `report_service_misa` table. All the data in the column will be lost.
  - You are about to drop the column `product_code` on the `report_service_misa` table. All the data in the column will be lost.
  - You are about to drop the column `product_name` on the `report_service_misa` table. All the data in the column will be lost.
  - You are about to drop the column `quantity` on the `report_service_misa` table. All the data in the column will be lost.
  - You are about to drop the column `unit_measurement` on the `report_service_misa` table. All the data in the column will be lost.
  - You are about to drop the column `vat_amount` on the `report_service_misa` table. All the data in the column will be lost.
  - You are about to drop the column `vat_rate` on the `report_service_misa` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "report_service_misa" DROP COLUMN "amount",
DROP COLUMN "exp_date",
DROP COLUMN "lot_number",
DROP COLUMN "price",
DROP COLUMN "product_code",
DROP COLUMN "product_name",
DROP COLUMN "quantity",
DROP COLUMN "unit_measurement",
DROP COLUMN "vat_amount",
DROP COLUMN "vat_rate",
ADD COLUMN     "amounts" TEXT[],
ADD COLUMN     "exp_dates" TEXT[],
ADD COLUMN     "lot_numbers" TEXT[],
ADD COLUMN     "paid_by_cash_or_loyalty" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "payments" JSONB,
ADD COLUMN     "prices" TEXT[],
ADD COLUMN     "product_codes" TEXT[],
ADD COLUMN     "product_groups" TEXT[],
ADD COLUMN     "product_names" TEXT[],
ADD COLUMN     "quantities" TEXT[],
ADD COLUMN     "unit_measurements" TEXT[],
ADD COLUMN     "vat_amounts" TEXT[],
ADD COLUMN     "vat_rates" TEXT[];
