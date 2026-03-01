UPDATE product_service_products 
SET estimated_usage_time_float = CAST(estimated_usage_time AS FLOAT)
WHERE estimated_usage_time IS NOT NULL 
  AND estimated_usage_time ~ '^[0-9]+\.?[0-9]*$';