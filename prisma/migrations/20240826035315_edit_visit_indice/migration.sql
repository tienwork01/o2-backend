-- Drop function and trigger
DROP TRIGGER IF EXISTS visit_index_trigger ON clinic_service_visits;
DROP FUNCTION IF EXISTS generate_visit_index;

-- CreateTable
CREATE TABLE IF NOT EXISTS "clinic_service_visit_indices" (
    "branch_id" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "current_index" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "clinic_service_visit_indices_pkey" PRIMARY KEY ("branch_id", "date")
);

-- Function to get and increment branch-specific index
CREATE OR REPLACE FUNCTION get_next_branch_index(p_branch_id INTEGER, p_date DATE)
RETURNS INTEGER AS $$
DECLARE
    next_index INTEGER;
BEGIN
    -- Insert a new record if it doesn't exist, or increment the existing one
    INSERT INTO clinic_service_visit_indices (branch_id, date, current_index)
    VALUES (p_branch_id, p_date, 1)
    ON CONFLICT (branch_id, date) DO UPDATE
    SET current_index = clinic_service_visit_indices.current_index + 1
    RETURNING current_index INTO next_index;

    RETURN next_index;
END;
$$ LANGUAGE plpgsql;

-- Function to update visit index
CREATE OR REPLACE FUNCTION update_visit_index()
RETURNS TRIGGER AS $$
DECLARE
    branch_id INTEGER;
    visit_date DATE;
    new_index INTEGER;
BEGIN
    -- Get the branch_id from the related tables
    SELECT csq.branch_id, DATE(csv.created_at)
    INTO branch_id, visit_date
    FROM clinic_service_visits csv
    JOIN clinic_service_visit_movements csvm ON csv.id = csvm.visit_id
    JOIN clinic_service_queues csq ON csvm.queue_id = csq.id
    WHERE csvm.id = NEW.id;

    -- If branch_id is not found, raise an exception
    IF branch_id IS NULL THEN
        RAISE EXCEPTION 'Cannot find branch_id for the visit movement (movement_id: %)', NEW.id;
    END IF;

-- Check if the visit already has an index
    IF (SELECT index FROM clinic_service_visits WHERE id = NEW.visit_id) = 0 THEN
        -- Get the next index for this branch and date
        new_index := get_next_branch_index(branch_id, visit_date);

        -- Update the index of the related visit
        UPDATE clinic_service_visits
        SET index = new_index
        WHERE id = NEW.visit_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop the old trigger if it exists
DROP TRIGGER IF EXISTS update_visit_index_trigger ON clinic_service_visit_movements;

-- Create the trigger to update visit index
CREATE TRIGGER update_visit_index_trigger
AFTER INSERT ON clinic_service_visit_movements
FOR EACH ROW
EXECUTE FUNCTION update_visit_index();

-- Optional: Function to initialize visit index (if needed)
CREATE OR REPLACE FUNCTION initialize_visit_index()
RETURNS TRIGGER AS $$
BEGIN
    NEW.index := 0;  -- Set initial index to 0
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Optional: Create a trigger to initialize visit index (if needed)
DROP TRIGGER IF EXISTS initialize_visit_index_trigger ON clinic_service_visits;

CREATE TRIGGER initialize_visit_index_trigger
BEFORE INSERT ON clinic_service_visits
FOR EACH ROW
EXECUTE FUNCTION initialize_visit_index();
