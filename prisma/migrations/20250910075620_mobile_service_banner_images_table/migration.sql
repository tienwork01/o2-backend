-- CreateTable
CREATE TABLE "mobile_service_banner_images" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "image_url" TEXT NOT NULL,
    "link_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mobile_service_banner_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "province_service_provinces_v2" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "province_service_provinces_v2_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "province_service_wards_v2" (
    "id" SERIAL NOT NULL,
    "district_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "province_service_wards_v2_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "province_service_wards_v2" ADD CONSTRAINT "province_service_wards_v2_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "province_service_provinces_v2"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
