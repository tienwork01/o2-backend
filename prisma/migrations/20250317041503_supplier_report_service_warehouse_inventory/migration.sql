/*
  Warnings:

  - The `supplier_id` column on the `report_service_warehouse_inventories` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `supplier_name` column on the `report_service_warehouse_inventories` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "report_service_warehouse_inventories" DROP COLUMN "supplier_id",
ADD COLUMN     "supplier_id" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
DROP COLUMN "supplier_name",
ADD COLUMN     "supplier_name" TEXT[] DEFAULT ARRAY[]::TEXT[];
