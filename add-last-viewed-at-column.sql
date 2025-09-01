-- Add last_viewed_at column to plans table if it doesn't exist
ALTER TABLE plans 
ADD COLUMN IF NOT EXISTS last_viewed_at TIMESTAMP WITH TIME ZONE;

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS plans_last_viewed_at_idx ON plans(last_viewed_at);
