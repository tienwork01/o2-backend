-- Migration: add branch_id to category_service_product_service_visit_types

-- Add column
ALTER TABLE "category_service_product_service_visit_types"
  ADD COLUMN "branch_id" INTEGER;

-- Foreign key to branches (categories)
ALTER TABLE "category_service_product_service_visit_types"
  ADD CONSTRAINT "category_service_product_service_visit_types_branch_id_fkey"
  FOREIGN KEY ("branch_id") REFERENCES "category_service_categories"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

