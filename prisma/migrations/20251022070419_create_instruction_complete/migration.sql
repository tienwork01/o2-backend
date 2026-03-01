CREATE TABLE "complaint_service_instruction_completions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "complaint_id" INTEGER NOT NULL,
    "instruction_id" INTEGER NOT NULL,
    "instruction" TEXT NOT NULL,
    "role_id" INTEGER NOT NULL,
    "completed_by" INTEGER NOT NULL,
    "completed_by_name" TEXT NOT NULL,
    "is_completed" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "complaint_service_instruction_completions_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "complaint_service_instruction_completions" ADD CONSTRAINT "complaint_service_instruction_completions_complaint_id_fkey" FOREIGN KEY ("complaint_id") REFERENCES "complaint_service_complaints"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
