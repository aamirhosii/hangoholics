-- Add is_admin column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT FALSE;

-- Set initial admin (you can replace this with your own user ID)
UPDATE users SET is_admin = TRUE WHERE id = '00000000-0000-0000-0000-000000000000' OR email = 'admin@example.com';
