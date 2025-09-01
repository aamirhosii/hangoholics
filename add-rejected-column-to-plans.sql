-- Add rejected column to plans table if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'plans'
        AND column_name = 'rejected'
    ) THEN
        ALTER TABLE plans ADD COLUMN rejected BOOLEAN DEFAULT NULL;
    END IF;
END $$;
