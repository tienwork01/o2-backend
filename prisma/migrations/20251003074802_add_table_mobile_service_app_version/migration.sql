-- CreateEnum
CREATE TYPE "MobilePlatform" AS ENUM ('ANDROID', 'IOS');

-- CreateTable
CREATE TABLE "mobile_service_app_versions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "version" TEXT NOT NULL,
    "mobile_platform" "MobilePlatform" NOT NULL,
    "mandatory" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mobile_service_app_versions_pkey" PRIMARY KEY ("id")
);
