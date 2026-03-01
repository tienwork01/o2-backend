/*
  Warnings:

  - Added the required column `updated_at` to the `province_service_districts` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `province_service_provinces` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `province_service_wards` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "province_service_districts" ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "province_service_provinces" ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "province_service_wards" ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL;
