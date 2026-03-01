/*
  Warnings:

  - You are about to drop the column `creator_id` on the `warehouse_service_import_transaction_items` table. All the data in the column will be lost.
  - You are about to drop the column `creator_name` on the `warehouse_service_import_transaction_items` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "warehouse_service_import_transaction_items" DROP COLUMN "creator_id",
DROP COLUMN "creator_name";
