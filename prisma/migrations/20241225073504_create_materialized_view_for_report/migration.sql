-- CreateIndex
CREATE INDEX "order_service_payments_order_id_created_at_idx" ON "order_service_payments"("order_id", "created_at");

-- Create materialized view
DROP MATERIALIZED VIEW IF EXISTS report_service_customer_last_purchases;
CREATE MATERIALIZED VIEW report_service_customer_last_purchases AS
WITH product_purchase_counts AS (
    SELECT
        osi.product_id,
        o.customer_id,
        COUNT(DISTINCT osi.order_id) AS total_purchases
    FROM order_service_items osi
        INNER JOIN order_service_orders o ON osi.order_id = o.id
    WHERE osi.quantity > 0
        AND o.is_active = true
        AND osi.is_active = true
        AND o.status IN ('PAID', 'EXPORTED')
    GROUP BY osi.product_id, o.customer_id)
SELECT 
    o.customer_id,
    o.customer_phone,
    o.customer_name,
    branch.id           as branch_id,
    branch.name         as branch_name,
    o.code              as order_code,
    ppc.total_purchases as product_quantity,
    psp.id              as product_id,
    psp.name            as product_name,
    routine.id          as routine_id,
    routine.name        as routine_value,
    psp.estimated_usage_time,
    MAX(osp.created_at) as last_purchase_date
FROM order_service_orders o
    INNER JOIN order_service_categories branch ON branch.id = o.branch_id
    INNER JOIN order_service_items osi ON osi.order_id = o.id
    INNER JOIN product_service_products psp ON psp.id = osi.product_id
    LEFT JOIN product_service_categories routine ON routine.id = psp.routine_id
    INNER JOIN order_service_payments osp ON osp.order_id = o.id
    LEFT JOIN product_purchase_counts ppc ON ppc.product_id = psp.id AND ppc.customer_id = o.customer_id
WHERE o.status IN ('PAID', 'EXPORTED')
    AND o.is_active = true
    AND osi.quantity > 0
    AND o.customer_id > 0
    AND psp.estimated_usage_time > 0
GROUP BY 
    o.customer_id, o.customer_name, o.customer_phone,
    branch.id, branch.name, o.code,
    osi.quantity, psp.id, psp.name,
    routine.id, routine.name, 
    psp.estimated_usage_time, ppc.total_purchases;

-- Create a unique index
CREATE UNIQUE INDEX idx_unique_customer_last_purchases
ON report_service_customer_last_purchases(customer_id, order_code, product_id, branch_id, last_purchase_date);

-- CreateIndex
CREATE INDEX idx_customer_last_purchases_dates
  ON report_service_customer_last_purchases(last_purchase_date, estimated_usage_time);

-- Create a function to refresh materialized view
CREATE OR REPLACE FUNCTION refresh_product_repurchase_stats()
RETURNS TEXT AS $$
BEGIN
    -- Tạo unique index nếu chưa có
    IF NOT EXISTS (
        SELECT 1 
        FROM pg_indexes 
        WHERE indexname = 'idx_unique_customer_last_purchases'
    ) THEN
        CREATE UNIQUE INDEX idx_unique_customer_last_purchases 
        ON report_service_customer_last_purchases(customer_id, order_code, product_id, branch_id, last_purchase_date);
    END IF;

    -- Refresh với CONCURRENTLY
    REFRESH MATERIALIZED VIEW CONCURRENTLY report_service_customer_last_purchases;
    RETURN 'Refresh completed';
END;
$$ LANGUAGE plpgsql;