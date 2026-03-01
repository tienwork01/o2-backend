-- CreateTable
CREATE TABLE "province_service_provinces" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "province_service_provinces_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "province_service_districts" (
    "id" SERIAL NOT NULL,
    "province_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "province_service_districts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "province_service_wards" (
    "id" SERIAL NOT NULL,
    "district_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "province_service_wards_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "province_service_districts" ADD CONSTRAINT "province_service_districts_province_id_fkey" FOREIGN KEY ("province_id") REFERENCES "province_service_provinces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "province_service_wards" ADD CONSTRAINT "province_service_wards_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "province_service_districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
