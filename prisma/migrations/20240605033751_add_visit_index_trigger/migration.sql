CREATE OR REPLACE FUNCTION generate_visit_index()
RETURNS TRIGGER AS $$
DECLARE
    current_date DATE := CURRENT_DATE;
    max_index INTEGER;
BEGIN
    -- Get the maximum index value for the current date
    SELECT COALESCE(MAX(index), 0)
    INTO max_index
    FROM clinic_service_visits
    WHERE DATE(created_at) = current_date;

    -- Set the new index value
    NEW.index := max_index + 1;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER visit_index_trigger
BEFORE INSERT ON clinic_service_visits
FOR EACH ROW
EXECUTE FUNCTION generate_visit_index();