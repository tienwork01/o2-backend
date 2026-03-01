-- CreateTable
CREATE TABLE "schedule_service_appointment_count_by_titles" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "title_id" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schedule_service_appointment_count_by_titles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "schedule_service_appointment_count_by_titles_platform_id_ti_key" ON "schedule_service_appointment_count_by_titles"("platform_id", "title_id", "date");
