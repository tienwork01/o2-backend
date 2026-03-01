-- AlterTable
ALTER TABLE "clinic_service_visits" ADD COLUMN     "is_information_form_filled_by_pharmacist" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "clinic_service_visit_complaints" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "visit_movement_id" INTEGER,
    "visit_id" INTEGER,
    "complaint_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_visit_complaints_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "clinic_service_visit_complaints" ADD CONSTRAINT "clinic_service_visit_complaints_visit_movement_id_fkey" FOREIGN KEY ("visit_movement_id") REFERENCES "clinic_service_visit_movements"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_visit_complaints" ADD CONSTRAINT "clinic_service_visit_complaints_visit_id_fkey" FOREIGN KEY ("visit_id") REFERENCES "clinic_service_visits"("id") ON DELETE SET NULL ON UPDATE CASCADE;