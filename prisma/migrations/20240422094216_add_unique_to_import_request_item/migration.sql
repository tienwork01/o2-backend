/*
  Warnings:

  - You are about to alter the column `code` on the `warehouse_service_import_transactions` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(32)`.
  - A unique constraint covering the columns `[platform_id,request_id,line_item_id]` on the table `warehouse_service_import_request_items` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "warehouse_service_import_transactions" ADD COLUMN     "note" TEXT,
ALTER COLUMN "code" SET DATA TYPE VARCHAR(32);

-- CreateIndex
CREATE UNIQUE INDEX "warehouse_service_import_request_items_platform_id_request__key" ON "warehouse_service_import_request_items"("platform_id", "request_id", "line_item_id");
