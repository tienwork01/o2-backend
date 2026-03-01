-- Drop the original column
ALTER TABLE product_service_products DROP COLUMN estimated_usage_time;

-- Rename the new column to the original name
ALTER TABLE product_service_products 
RENAME COLUMN estimated_usage_time_float TO estimated_usage_time;