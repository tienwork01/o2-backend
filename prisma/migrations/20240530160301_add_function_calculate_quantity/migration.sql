-- Function to calculate the available quantity for a product
CREATE OR REPLACE FUNCTION calculate_available_quantity(
    product_id INT,
    warehouse_id INT,
    platform_id INT
)
RETURNS INT
AS $$
DECLARE
    available_quantity INT;
    physical_quantity INT;
    requested_quantity INT;
    exported_quantity INT;
BEGIN
    -- Get the physical quantity from the warehouse_service_barcode_stocks table
    SELECT COALESCE(SUM(wsbs.quantity), 0) INTO physical_quantity
    FROM warehouse_service_barcode_stocks wsbs
    JOIN warehouse_service_barcodes wsb ON wsbs.barcode_id = wsb.id
    JOIN warehouse_service_categories wsc ON wsbs.stock_zone_id = wsc.id
    WHERE wsb.product_id = calculate_available_quantity.product_id
        AND wsbs.warehouse_id = calculate_available_quantity.warehouse_id
        AND wsbs.platform_id = calculate_available_quantity.platform_id
        AND CAST(wsc.metadata ->>'isSaleArea' as BOOLEAN) = TRUE;

    -- Calculate the requested quantity for the product from the warehouse_service_export_request_items table
    SELECT COALESCE(SUM(wsei.requested_quantity), 0) INTO requested_quantity
    FROM warehouse_service_export_request_items wsei
    JOIN warehouse_service_export_requests wser ON wsei.request_id = wser.id
    WHERE wsei.product_id = calculate_available_quantity.product_id
        AND wser.warehouse_id = calculate_available_quantity.warehouse_id
        AND wser.platform_id = calculate_available_quantity.platform_id
        AND wser.status IN ('NEW', 'PARTIAL_OPEN')
        AND wser.type_id = (SELECT id FROM warehouse_service_categories WHERE name = 'Xuất đơn bán')
        AND wser.is_active = TRUE;

    -- Calculate the exported quantity for the product from the warehouse_service_export_request_items table
    SELECT COALESCE(SUM(wsei.exported_quantity), 0) INTO exported_quantity
    FROM warehouse_service_export_request_items wsei
    JOIN warehouse_service_export_requests wser ON wsei.request_id = wser.id
    WHERE wsei.product_id = calculate_available_quantity.product_id
        AND wser.warehouse_id = calculate_available_quantity.warehouse_id
        AND wser.platform_id = calculate_available_quantity.platform_id
        AND wser.status = 'PARTIAL_OPEN'
        AND wser.type_id = (SELECT id FROM warehouse_service_categories WHERE name = 'Xuất đơn bán')
        AND wser.is_active = TRUE;

    available_quantity := physical_quantity - (requested_quantity - exported_quantity);

    RETURN available_quantity;
END;
$$ LANGUAGE plpgsql;

-- Update the available_quantity for the given product_ids
CREATE OR REPLACE PROCEDURE update_available_quantity(
    warehouse_id INT,
    platform_id INT,
    product_ids INT[] DEFAULT NULL
)
AS $$
BEGIN
    IF product_ids IS NULL OR array_length(product_ids, 1) = 0 THEN
        -- Update all products in the warehouse
        UPDATE warehouse_service_product_stocks
        SET available_quantity = calculate_available_quantity(
            warehouse_service_product_stocks.product_id,
            warehouse_service_product_stocks.warehouse_id,
            warehouse_service_product_stocks.platform_id
        )
        WHERE warehouse_service_product_stocks.warehouse_id = update_available_quantity.warehouse_id
            AND warehouse_service_product_stocks.platform_id = update_available_quantity.platform_id;
    ELSE
        -- Update specific products
        UPDATE warehouse_service_product_stocks
        SET available_quantity = calculate_available_quantity(
            warehouse_service_product_stocks.product_id,
            warehouse_service_product_stocks.warehouse_id,
            warehouse_service_product_stocks.platform_id
        )
        WHERE warehouse_service_product_stocks.product_id = ANY(update_available_quantity.product_ids)
            AND warehouse_service_product_stocks.warehouse_id = update_available_quantity.warehouse_id
            AND warehouse_service_product_stocks.platform_id = update_available_quantity.platform_id;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- CALL update_available_quantity( 44, 1, ARRAY[1]);