-- CreateTable
CREATE TABLE "clinic_service_important_notes" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_important_notes_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "clinic_service_important_notes" ADD CONSTRAINT "clinic_service_important_notes_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_service_customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
