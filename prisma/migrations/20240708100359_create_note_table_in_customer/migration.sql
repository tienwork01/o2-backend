/*
  Warnings:

  - The primary key for the `clinic_service_note_received_titles` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `received_title_id` on the `customer_service_notes` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "customer_service_notes" DROP CONSTRAINT "customer_service_notes_received_title_id_fkey";

-- AlterTable
ALTER TABLE "clinic_service_note_received_titles" DROP CONSTRAINT "clinic_service_note_received_titles_pkey",
ADD CONSTRAINT "clinic_service_note_received_titles_pkey" PRIMARY KEY ("platform_id", "note_id", "received_title_id");

-- AlterTable
ALTER TABLE "customer_service_notes" DROP COLUMN "received_title_id";

-- CreateTable
CREATE TABLE "customer_service_note_received_titles" (
    "platform_id" INTEGER NOT NULL,
    "note_id" INTEGER NOT NULL,
    "received_title_id" INTEGER NOT NULL,

    CONSTRAINT "customer_service_note_received_titles_pkey" PRIMARY KEY ("platform_id","note_id","received_title_id")
);

-- AddForeignKey
ALTER TABLE "customer_service_note_received_titles" ADD CONSTRAINT "customer_service_note_received_titles_note_id_fkey" FOREIGN KEY ("note_id") REFERENCES "customer_service_notes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_service_note_received_titles" ADD CONSTRAINT "customer_service_note_received_titles_received_title_id_fkey" FOREIGN KEY ("received_title_id") REFERENCES "customer_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
