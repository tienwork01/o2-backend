-- AlterTable
ALTER TABLE "clinic_service_prioritized_checkup_counts" ADD COLUMN     "branch_id" INTEGER;

-- AddForeignKey
ALTER TABLE "clinic_service_prioritized_checkup_counts" ADD CONSTRAINT "clinic_service_prioritized_checkup_counts_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "clinic_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
