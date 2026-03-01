CREATE OR REPLACE FUNCTION calculate_available_quantity(product_id integer, warehouse_id integer, platform_id integer) RETURNS integer
    LANGUAGE plpgsql
AS $$
DECLARE
    available_quantity INT;
    physical_quantity INT;
    pending_export_quantity INT;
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

    -- Calculate the pending export quantity (requested but not yet exported) for the product
    SELECT COALESCE(SUM(wsei.requested_quantity - wsei.exported_quantity), 0) INTO pending_export_quantity
    FROM warehouse_service_export_request_items wsei
    JOIN warehouse_service_export_requests wser ON wsei.request_id = wser.id
    WHERE wsei.product_id = calculate_available_quantity.product_id
        AND wser.warehouse_id = calculate_available_quantity.warehouse_id
        AND wser.platform_id = calculate_available_quantity.platform_id
        AND wser.status IN ('NEW', 'PARTIAL_OPEN')
        AND wser.type_id = (SELECT id FROM warehouse_service_categories WHERE name = 'Xuất đơn bán');

    available_quantity := physical_quantity - pending_export_quantity;

    RETURN available_quantity;
END;
$$;