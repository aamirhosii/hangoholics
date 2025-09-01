-- Create a function to increment plan view count
CREATE OR REPLACE FUNCTION increment_plan_view_count(plan_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE plans
  SET 
    view_count = COALESCE(view_count, 0) + 1,
    last_viewed_at = NOW()
  WHERE id = plan_id;
END;
$$ LANGUAGE plpgsql;
