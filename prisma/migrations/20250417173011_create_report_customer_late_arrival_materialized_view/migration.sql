-- Drop existing materialized view if it exists
DROP MATERIALIZED VIEW IF EXISTS mv_customer_late_arrival;

-- Create materialized view using CTEs
CREATE MATERIALIZED VIEW mv_customer_late_arrival AS
WITH latest_appointments AS (
    SELECT DISTINCT ON (v.customer_id)
        v.platform_id,
        v.customer_id,
        v.customer_name,
        v.customer_phone,
        v.staff_id,
        v.staff_name,
        v.id AS visit_id,
        v.visit_count,
        fa.id AS appointment_id,
        fa.appointment_date,
        fa.branch_id
    FROM clinic_service_visits v
    JOIN clinic_service_follow_up_appointments fa ON fa.visit_id = v.id
    WHERE v.is_active = TRUE
      AND v.platform_id = 1
      AND v.staff_id IS NOT NULL
      AND v.staff_id <> 0
    ORDER BY v.customer_id, fa.id DESC
),

filtered_appointments AS (
    SELECT
        fa.platform_id,
        fa.customer_id,
        fa.customer_name,
        fa.customer_phone,
        fa.staff_id,
        fa.staff_name,
        fa.visit_id,
        fa.visit_count,
        fa.appointment_id,
        fa.appointment_date,
        fa.branch_id,
        EXTRACT(DAY FROM 
            date_trunc('day', CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh') - 
            date_trunc('day', (fa.appointment_date AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Ho_Chi_Minh')
        ) AS days_overdue
    FROM latest_appointments fa
    WHERE 
        date_trunc('day', (fa.appointment_date AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Ho_Chi_Minh') <
        date_trunc('day', CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')
        AND date((fa.appointment_date AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Ho_Chi_Minh') >= 
            date(CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh' - INTERVAL '2 years')
),

latest_visits AS (
    SELECT DISTINCT ON (v.customer_id)
        v.customer_id,
        v.id,
        v.staff_id
    FROM clinic_service_visits v
    WHERE v.is_active = TRUE
      AND v.platform_id = 1
    ORDER BY v.customer_id, v.id DESC
),

latest_complaints AS (
    SELECT DISTINCT ON (c.customer_id)
        c.customer_id,
        c.id AS complaint_id,
        c.issue AS last_complaint_issue,
        c.created_at AS last_complaint_date,
        c.solution AS last_complaint_solution,
        c.title_id
    FROM complaint_service_complaints c
    WHERE c.is_active = TRUE
    ORDER BY c.customer_id, c.id DESC
)

SELECT
    a.platform_id,
    a.customer_id,
    a.customer_name,
    a.customer_phone,
    a.staff_id,
    a.staff_name,
    COALESCE(a.visit_count, 0) AS visit_count,
    CASE
        WHEN lv.staff_id IS NOT NULL AND lv.staff_id > 0 THEN TRUE
        ELSE FALSE
    END AS has_doctor,
    b.id AS branch_id,
    b.name AS branch_name,
    a.appointment_date,
    a.days_overdue,
    s.name AS stage_name,
    COALESCE((
        SELECT json_agg(p.name)
        FROM clinic_service_clinical_progresses p
        WHERE p.visit_id = lv.id
    ), '[]'::json) AS progress_name,
    c.last_complaint_issue,
    c.last_complaint_date,
    c.last_complaint_solution,
    COALESCE((
        SELECT json_agg(json_build_object('id', t.id, 'name', t.name))
        FROM complaint_service_topics ct
        JOIN complaint_service_categories t ON ct.topic_id = t.id
        WHERE ct.complaint_id = c.complaint_id AND ct.is_active = TRUE
    ), '[]'::json) AS last_complaint_topics,
    ct.name AS last_complaint_title,
    COALESCE((
        SELECT SUM(
            CASE
                WHEN o.order_type = 'SO' THEN o.total_amount
                ELSE o.total_amount * -1
            END
        )
        FROM order_service_orders o
        WHERE o.visit_id = a.visit_id
          AND o.status = ANY (ARRAY['PAID', 'REFUNDED', 'IMPORTED', 'EXPORTED'])
    ), 0) AS total_amount
FROM filtered_appointments a
LEFT JOIN clinic_service_categories b ON a.branch_id = b.id
LEFT JOIN latest_visits lv ON lv.customer_id = a.customer_id
LEFT JOIN latest_complaints c ON c.customer_id = a.customer_id
LEFT JOIN clinic_service_categories ct ON ct.id = c.title_id
LEFT JOIN clinic_service_clinical_stages s ON s.visit_id = lv.id;

CREATE UNIQUE INDEX CONCURRENTLY idx_mv_customer_late_arrival_customer_id ON mv_customer_late_arrival(customer_id);
CREATE INDEX idx_mv_customer_late_arrival_customer_name ON mv_customer_late_arrival(customer_name);
CREATE INDEX idx_mv_customer_late_arrival_customer_phone ON mv_customer_late_arrival(customer_phone);
CREATE INDEX idx_mv_customer_late_arrival_branch_id ON mv_customer_late_arrival(branch_id);
CREATE INDEX idx_mv_customer_late_arrival_appointment_date ON mv_customer_late_arrival(appointment_date);
CREATE INDEX idx_mv_customer_late_arrival_days_overdue ON mv_customer_late_arrival(days_overdue);
CREATE INDEX idx_mv_customer_late_arrival_stage_id ON mv_customer_late_arrival(stage_name);
CREATE INDEX idx_mv_customer_late_arrival_staff_id ON mv_customer_late_arrival(staff_id);
CREATE INDEX idx_mv_customer_late_arrival_has_doctor ON mv_customer_late_arrival(has_doctor);

-- Optional refresh function
CREATE OR REPLACE FUNCTION refresh_mv_customer_late_arrival()
RETURNS TEXT AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_customer_late_arrival;
    RETURN 'Refresh completed';
END;
$$ LANGUAGE plpgsql;