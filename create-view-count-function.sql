-- Create a function to atomically increment the view count
CREATE OR REPLACE FUNCTION increment_plan_view_count(plan_id VARCHAR)
RETURNS void AS $$
BEGIN
  UPDATE plans
  SET 
    view_count = COALESCE(view_count, 0) + 1,
    last_calculated_at = CURRENT_TIMESTAMP
  WHERE id = plan_id;
END;
$$ LANGUAGE plpgsql;
