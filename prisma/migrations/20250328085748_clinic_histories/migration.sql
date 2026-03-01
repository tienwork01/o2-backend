-- CreateTable
CREATE TABLE "clinic_service_prescription_histories" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "visit_id" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "action_detail" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinic_service_prescription_histories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_service_visit_movement_histories" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "visit_id" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "action_detail" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinic_service_visit_movement_histories_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "clinic_service_prescription_histories" ADD CONSTRAINT "clinic_service_prescription_histories_visit_id_fkey" FOREIGN KEY ("visit_id") REFERENCES "clinic_service_visits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_visit_movement_histories" ADD CONSTRAINT "clinic_service_visit_movement_histories_visit_id_fkey" FOREIGN KEY ("visit_id") REFERENCES "clinic_service_visits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
