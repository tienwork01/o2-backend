-- CreateTable
CREATE TABLE "complaint_service_instructions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "title_id" INTEGER NOT NULL,
    "topic_id" INTEGER NOT NULL,
    "instruction" TEXT NOT NULL,
    "index" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "complaint_service_instructions_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "complaint_service_instructions" ADD CONSTRAINT "complaint_service_instructions_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "complaint_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_service_instructions" ADD CONSTRAINT "complaint_service_instructions_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "complaint_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_service_instructions" ADD CONSTRAINT "complaint_service_instructions_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "complaint_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;