-- CreateTable
CREATE TABLE "clinic_service_notes" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "visit_id" INTEGER NOT NULL,
    "creator_id" INTEGER NOT NULL,
    "creator_title_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "creator_phone" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_service_note_received_titles" (
    "platform_id" INTEGER NOT NULL,
    "note_id" INTEGER NOT NULL,
    "received_title_id" INTEGER NOT NULL,

    CONSTRAINT "clinic_service_note_received_titles_pkey" PRIMARY KEY ("note_id","received_title_id")
);

-- AddForeignKey
ALTER TABLE "clinic_service_notes" ADD CONSTRAINT "clinic_service_notes_visit_id_fkey" FOREIGN KEY ("visit_id") REFERENCES "clinic_service_visits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_notes" ADD CONSTRAINT "clinic_service_notes_creator_title_id_fkey" FOREIGN KEY ("creator_title_id") REFERENCES "clinic_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_note_received_titles" ADD CONSTRAINT "clinic_service_note_received_titles_note_id_fkey" FOREIGN KEY ("note_id") REFERENCES "clinic_service_notes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_note_received_titles" ADD CONSTRAINT "clinic_service_note_received_titles_received_title_id_fkey" FOREIGN KEY ("received_title_id") REFERENCES "clinic_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
