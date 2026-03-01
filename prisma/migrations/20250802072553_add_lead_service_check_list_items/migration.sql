
-- CreateTable
CREATE TABLE "lead_service_checklist_items" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "sort_order" INTEGER,
    "status_id" INTEGER NOT NULL,
    "status_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_service_checklist_items_pkey" PRIMARY KEY ("id")
);
