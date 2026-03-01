/*
  Warnings:

  - You are about to alter the column `sku` on the `warehouse_service_import_request_items` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `code` on the `warehouse_service_import_requests` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(32)`.
  - You are about to alter the column `reference_code` on the `warehouse_service_import_requests` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(32)`.
  - You are about to alter the column `note` on the `warehouse_service_import_requests` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.

*/
-- AlterTable
ALTER TABLE "warehouse_service_import_request_items" ALTER COLUMN "sku" SET DATA TYPE VARCHAR(50);

-- AlterTable
ALTER TABLE "warehouse_service_import_requests" ALTER COLUMN "code" SET DATA TYPE VARCHAR(32),
ALTER COLUMN "reference_code" SET DATA TYPE VARCHAR(32),
ALTER COLUMN "note" SET DATA TYPE VARCHAR(255);

-- CreateIndex
CREATE INDEX "warehouse_service_import_requests_creator_id_reference_code_idx" ON "warehouse_service_import_requests"("creator_id", "reference_code");
