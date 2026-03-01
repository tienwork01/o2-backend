-- CreateEnum
CREATE TYPE "ImageType" AS ENUM ('BEFORE_SKIN_CARE', 'AFTER_SKIN_CARE', 'OTHERS');

-- CreateTable
CREATE TABLE "clinic_service_image" (
    "id" SERIAL NOT NULL,
    "visit_id" INTEGER NOT NULL,
    "type" "ImageType" NOT NULL,
    "url" TEXT NOT NULL,
    "create_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_active" BOOLEAN NOT NULL,

    CONSTRAINT "clinic_service_image_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "clinic_service_image" ADD CONSTRAINT "clinic_service_image_visit_id_fkey" FOREIGN KEY ("visit_id") REFERENCES "clinic_service_visits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
